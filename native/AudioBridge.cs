// Read-only process WASAPI loopback, PCM stays in memory. Windows build 20348+.
// Based on documented Microsoft ApplicationLoopback interfaces (MIT sample).
using System;
using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Threading;
using System.Collections.Generic;

[ComImport, Guid("72A22D78-CDE4-431D-B8CC-843A71199B6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IActivateOperation { [PreserveSig] int GetActivateResult(out int result, [MarshalAs(UnmanagedType.IUnknown)] out object client); }
[ComVisible(true), Guid("41D949AB-9862-444A-80F6-C261334DA5EB"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IActivateCallback { [PreserveSig] int ActivateCompleted(IActivateOperation op); }
[ComVisible(true), Guid("94EA2B94-E9CC-49E0-C0FF-EE64CA8F5B90"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAgileObject { }
[StructLayout(LayoutKind.Sequential, Pack=2)]
public struct WaveFormat { public ushort tag, channels; public uint rate, bytesPerSec; public ushort blockAlign, bits, extra; }
[StructLayout(LayoutKind.Explicit, Size=24)]
public struct PropVariant { [FieldOffset(0)] public ushort type; [FieldOffset(8)] public uint size; [FieldOffset(16)] public IntPtr data; }
[ComImport, Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAudioClient {
 [PreserveSig] int Initialize(int shareMode, uint flags, long duration, long periodicity, ref WaveFormat format, IntPtr session);
 [PreserveSig] int GetBufferSize(out uint size);
 [PreserveSig] int GetStreamLatency(out long latency);
 [PreserveSig] int GetCurrentPadding(out uint frames);
 [PreserveSig] int IsFormatSupported(int mode, IntPtr format, out IntPtr closest);
 [PreserveSig] int GetMixFormat(out IntPtr format);
 [PreserveSig] int GetDevicePeriod(out long def, out long min);
 [PreserveSig] int Start();
 [PreserveSig] int Stop();
 [PreserveSig] int Reset();
 [PreserveSig] int SetEventHandle(IntPtr handle);
 [PreserveSig] int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object service);
}
[ComImport, Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAudioCaptureClient {
 [PreserveSig] int GetBuffer(out IntPtr data, out uint frames, out uint flags, out ulong position, out ulong qpc);
 [PreserveSig] int ReleaseBuffer(uint frames);
 [PreserveSig] int GetNextPacketSize(out uint frames);
}
[ComVisible(true), ClassInterface(ClassInterfaceType.None)]
public sealed class Activation : IActivateCallback, IAgileObject {
 public readonly ManualResetEvent Done = new ManualResetEvent(false);
 public IAudioClient Client; public int Error;
 public int ActivateCompleted(IActivateOperation op) {
  try { object client; int result; Error=op.GetActivateResult(out result,out client); if(Error>=0) Error=result; if(Error>=0) Client=(IAudioClient)client; }
  catch(Exception ex) { Error=Marshal.GetHRForException(ex); } finally { Done.Set(); } return 0;
 }
}
class AudioBridge {
 [DllImport("Mmdevapi.dll", CharSet=CharSet.Unicode)] static extern int ActivateAudioInterfaceAsync(string path, ref Guid iid, ref PropVariant parameters, IActivateCallback callback, out IActivateOperation operation);
 [DllImport("kernel32.dll", SetLastError=true)] static extern IntPtr CreateToolhelp32Snapshot(uint flags,uint pid);
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern bool Process32FirstW(IntPtr snapshot, ref ProcessEntry entry);
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern bool Process32NextW(IntPtr snapshot, ref ProcessEntry entry);
 [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
 [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)] struct ProcessEntry {
  public uint size, usage, pid; public IntPtr heap; public uint module, threads, parent; public int priority; public uint flags;
  [MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)] public string name;
 }
 static volatile bool stopping;
 static volatile string preferredPlayer = "";
 static readonly CultureInfo CI=CultureInfo.InvariantCulture;
 static void Check(int hr) { if(hr<0) Marshal.ThrowExceptionForHR(hr); }
 static void Send(string json) { try { Console.WriteLine(json); Console.Out.Flush(); } catch { stopping=true; } }
 static uint FindProcessByNames(params string[] names) {
  IntPtr h=CreateToolhelp32Snapshot(2,0); if(h==new IntPtr(-1)) return 0;
  try {
   var entry=new ProcessEntry();entry.size=(uint)Marshal.SizeOf(entry);var found=new Dictionary<uint,uint>();
   if(Process32FirstW(h,ref entry)) do {
    for(int i=0;i<names.Length;i++) {
     if(String.Equals(entry.name,names[i],StringComparison.OrdinalIgnoreCase)) { found[entry.pid]=entry.parent; break; }
    }
   } while(Process32NextW(h,ref entry));
   uint root=0;foreach(var pair in found) if(!found.ContainsKey(pair.Value)&&(root==0||pair.Key<root))root=pair.Key;return root;
  } finally { CloseHandle(h); }
 }
 static uint FindMusicPlayer() {
  string pref = preferredPlayer;
  if(pref == "apple") {
   uint ap = FindProcessByNames("AppleMusic.exe","iTunes.exe");
   if(ap != 0) return ap;
  }
  uint ne = FindProcessByNames("cloudmusic.exe");
  if(pref == "netease" && ne != 0) return ne;
  if(ne != 0) return ne;
  return FindProcessByNames("AppleMusic.exe","iTunes.exe");
 }
 static void Capture(uint pid, bool testTarget) {
  var callback=new Activation();IActivateOperation op=null;IAudioClient client=null;IAudioCaptureClient capture=null;
  IntPtr parameters=Marshal.AllocHGlobal(12);var ready=new AutoResetEvent(false);
  try {
   Marshal.WriteInt32(parameters,0,1);Marshal.WriteInt32(parameters,4,(int)pid);Marshal.WriteInt32(parameters,8,0);
   var variant=new PropVariant {type=65,size=12,data=parameters};Guid clientId=typeof(IAudioClient).GUID;
   Check(ActivateAudioInterfaceAsync("VAD\\Process_Loopback",ref clientId,ref variant,callback,out op));
   if(!callback.Done.WaitOne(8000)) { Send("{\"kind\":\"audio\",\"status\":\"error\",\"code\":\"activation-timeout\"}"); Environment.Exit(2); }
   Check(callback.Error);client=callback.Client;
   var format=new WaveFormat {tag=1,channels=2,rate=44100,bits=16,blockAlign=4,bytesPerSec=176400};
   Check(client.Initialize(0,0x80060000,0,0,ref format,IntPtr.Zero));
   Guid captureId=typeof(IAudioCaptureClient).GUID;object service;Check(client.GetService(ref captureId,out service));capture=(IAudioCaptureClient)service;
   Check(client.SetEventHandle(ready.SafeWaitHandle.DangerousGetHandle()));Check(client.Start());
   var timer=Stopwatch.StartNew();long lastEmit=0,lastCheck=0;double power=0,bassPower=0,midPower=0,low=0,midLow=0;long samples=0;short[] pcm=new short[8192];
   while(!stopping) {
    ready.WaitOne(12);uint count;Check(capture.GetNextPacketSize(out count));
    while(count>0) {
     IntPtr data;uint frames,flags;ulong position,qpc;Check(capture.GetBuffer(out data,out frames,out flags,out position,out qpc));
     try {
      int length=checked((int)frames*2);if(pcm.Length<length)pcm=new short[length];
      if((flags&2)==0)Marshal.Copy(data,pcm,0,length);
      for(int i=0;i<length;i+=2) { double sample=(flags&2)!=0?0:(pcm[i]+(double)pcm[i+1])/65536.0;low+=0.021*(sample-low);midLow+=0.20*(sample-midLow);double mid=midLow-low;power+=sample*sample;bassPower+=low*low;midPower+=mid*mid;samples++; }
     } finally { Check(capture.ReleaseBuffer(frames)); }
     Check(capture.GetNextPacketSize(out count));
    }
    long now=timer.ElapsedMilliseconds;
    if(now-lastEmit>=25) {
     double rms=samples>0?Math.Sqrt(power/samples):0,bass=samples>0?Math.Sqrt(bassPower/samples):0,mid=samples>0?Math.Sqrt(midPower/samples):0;
     Send("{\"kind\":\"audio\",\"status\":\"ready\",\"pid\":"+pid+",\"rms\":"+rms.ToString("F6",CI)+",\"bass\":"+bass.ToString("F6",CI)+",\"mid\":"+mid.ToString("F6",CI)+"}");
     lastEmit=now;power=0;bassPower=0;midPower=0;samples=0;
    }
    if(now-lastCheck>1000) { lastCheck=now; if(testTarget){try{if(Process.GetProcessById((int)pid).HasExited)break;}catch{break;}}else if(FindMusicPlayer()!=pid)break; }
   }
  } finally {
   if(client!=null)try{client.Stop();}catch{}
   if(capture!=null)Marshal.ReleaseComObject(capture);if(client!=null)Marshal.ReleaseComObject(client);if(op!=null)Marshal.ReleaseComObject(op);
   Marshal.FreeHGlobal(parameters);ready.Dispose();callback.Done.Dispose();GC.KeepAlive(callback);
  }
 }
 [MTAThread] static void Main(string[] args) {
  // stdin EOF terminates the helper even if the Electron parent crashes; "prefer <player>" switches target.
  new Thread(()=>{try{string line;while((line=Console.ReadLine())!=null){if(line.StartsWith("prefer "))preferredPlayer=line.Substring(7).Trim().ToLowerInvariant();}}catch{}stopping=true;}) {IsBackground=true}.Start();
  uint testPid=0;if(args.Length==2&&args[0]=="--test-pid")UInt32.TryParse(args[1],out testPid);
  while(!stopping) {
   uint pid=testPid!=0?testPid:FindMusicPlayer();
   if(pid==0){Send("{\"kind\":\"audio\",\"status\":\"waiting\",\"pid\":0,\"rms\":0,\"bass\":0}");Thread.Sleep(1000);continue;}
   try { Capture(pid,testPid!=0); }
   catch(Exception ex){Send("{\"kind\":\"audio\",\"status\":\"error\",\"code\":\""+Marshal.GetHRForException(ex).ToString("X8")+"\",\"pid\":"+pid+"}");Thread.Sleep(3000);}
  }
 }
}
