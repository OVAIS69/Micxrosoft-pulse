# PulseFX — Windows core-audio device helper.
# Runs with Windows PowerShell 5.1 (no extra modules required).
# Output is tab-separated UTF-8 so the Electron main process can parse it.
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('detect', 'setdefault')]
  [string]$Action,
  [string]$Id = ''
)

$ErrorActionPreference = 'Stop'
try {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
} catch { }

Add-Type -Language CSharp -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

namespace PulseFxAudio
{
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    internal class MMDeviceEnumeratorComObject { }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IMMDeviceEnumerator
    {
        [PreserveSig] int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IMMDeviceCollection ppDevices);
        [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
        [PreserveSig] int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string pwstrId, out IMMDevice ppDevice);
        [PreserveSig] int RegisterEndpointNotificationCallback(IntPtr pClient);
        [PreserveSig] int UnregisterEndpointNotificationCallback(IntPtr pClient);
    }

    [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IMMDeviceCollection
    {
        [PreserveSig] int GetCount(out uint pcDevices);
        [PreserveSig] int Item(uint nDevice, out IMMDevice ppDevice);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IMMDevice
    {
        [PreserveSig] int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
        [PreserveSig] int OpenPropertyStore(int stgmAccess, out IPropertyStore ppProperties);
        [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string ppstrId);
        [PreserveSig] int GetState(out int pdwState);
    }

    [StructLayout(LayoutKind.Sequential)]
    internal struct PROPERTYKEY
    {
        public Guid fmtid;
        public uint pid;
    }

    [ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IPropertyStore
    {
        [PreserveSig] int GetCount(out uint cProps);
        [PreserveSig] int GetAt(uint iProp, out PROPERTYKEY pkey);
        [PreserveSig] int GetValue(ref PROPERTYKEY key, IntPtr pv);
        [PreserveSig] int SetValue(ref PROPERTYKEY key, IntPtr pv);
        [PreserveSig] int Commit();
    }

    [ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")]
    internal class PolicyConfigClient { }

    [ComImport, Guid("f8679f50-850a-41cf-9c72-430f290290c8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    internal interface IPolicyConfig
    {
        [PreserveSig] int GetMixFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr ppFormat);
        [PreserveSig] int GetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, [MarshalAs(UnmanagedType.Bool)] bool bDefault, IntPtr ppFormat);
        [PreserveSig] int ResetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName);
        [PreserveSig] int SetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pEndpointFormat, IntPtr mixFormat);
        [PreserveSig] int GetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, [MarshalAs(UnmanagedType.Bool)] bool bDefault, IntPtr pmftDefaultPeriod, IntPtr pmftMinimumPeriod);
        [PreserveSig] int SetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pmftPeriod);
        [PreserveSig] int GetShareMode([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pMode);
        [PreserveSig] int SetShareMode([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr mode);
        [PreserveSig] int GetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, [MarshalAs(UnmanagedType.Bool)] bool bFxStore, IntPtr key, IntPtr pv);
        [PreserveSig] int SetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, [MarshalAs(UnmanagedType.Bool)] bool bFxStore, IntPtr key, IntPtr pv);
        [PreserveSig] int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, int role);
        [PreserveSig] int SetEndpointVisibility([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, [MarshalAs(UnmanagedType.Bool)] bool bVisible);
    }

    public static class Api
    {
        private const int eRender = 0;
        private const int eCapture = 1;
        private const int eConsole = 0;
        private const int eMultimedia = 1;
        private const int eCommunications = 2;
        private const int DEVICE_STATE_ACTIVE = 1;

        private static string FriendlyName(IMMDevice device)
        {
            try
            {
                IPropertyStore store;
                if (device.OpenPropertyStore(0, out store) != 0 || store == null) return "";
                PROPERTYKEY key;
                key.fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0");
                key.pid = 14;
                IntPtr pv = Marshal.AllocCoTaskMem(32);
                try
                {
                    for (int i = 0; i < 32; i++) Marshal.WriteByte(pv, i, 0);
                    if (store.GetValue(ref key, pv) != 0) return "";
                    ushort vt = (ushort)Marshal.ReadInt16(pv);
                    if (vt != 31) return ""; // VT_LPWSTR
                    IntPtr str = Marshal.ReadIntPtr(pv, 8);
                    return str == IntPtr.Zero ? "" : Marshal.PtrToStringUni(str);
                }
                finally
                {
                    Marshal.FreeCoTaskMem(pv);
                }
            }
            catch
            {
                return "";
            }
        }

        private static void AppendEndpoints(IMMDeviceEnumerator enumerator, int flow, string label, List<string> lines)
        {
            try
            {
                IMMDeviceCollection coll;
                if (enumerator.EnumAudioEndpoints(flow, DEVICE_STATE_ACTIVE, out coll) != 0 || coll == null) return;
                uint count;
                coll.GetCount(out count);
                for (uint i = 0; i < count; i++)
                {
                    IMMDevice dev;
                    if (coll.Item(i, out dev) != 0 || dev == null) continue;
                    string id;
                    int state;
                    dev.GetId(out id);
                    dev.GetState(out state);
                    lines.Add(label + "\t" + id + "\t" + FriendlyName(dev) + "\t" + state);
                }
            }
            catch { }
        }

        // Lines:
        //   DEFAULT <id> <name>      (default render endpoint, eMultimedia role)
        //   RENDER  <id> <name> <state>
        //   CAPTURE <id> <name> <state>
        public static string ListActive()
        {
            var lines = new List<string>();
            var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
            try
            {
                IMMDevice def;
                if (enumerator.GetDefaultAudioEndpoint(eRender, eMultimedia, out def) == 0 && def != null)
                {
                    string id;
                    def.GetId(out id);
                    lines.Add("DEFAULT\t" + id + "\t" + FriendlyName(def));
                }
            }
            catch { }
            AppendEndpoints(enumerator, eRender, "RENDER", lines);
            AppendEndpoints(enumerator, eCapture, "CAPTURE", lines);
            return string.Join("\n", lines);
        }

        public static int SetDefault(string id)
        {
            var policy = (IPolicyConfig)(new PolicyConfigClient());
            int last = 0;
            foreach (int role in new[] { eConsole, eMultimedia, eCommunications })
            {
                int hr = policy.SetDefaultEndpoint(id, role);
                if (hr != 0) last = hr;
            }
            return last;
        }
    }
}
'@

switch ($Action) {
  'detect' {
    [PulseFxAudio.Api]::ListActive()
  }
  'setdefault' {
    if (-not $Id) { throw 'Missing -Id' }
    $hr = [PulseFxAudio.Api]::SetDefault($Id)
    "RESULT`t{0:X8}" -f $hr
  }
}
