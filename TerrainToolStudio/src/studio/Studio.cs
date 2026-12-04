// Terrain Tool Studio: unpacks the editor it carries and shows it in its own window.
// The window is drawn by Microsoft Edge in app mode, which Windows 10 and 11 include.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Terrain Tool Studio")]
[assembly: AssemblyProduct("Terrain Tool Studio")]
[assembly: AssemblyDescription("Landscape and block-out editor")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

static class Studio
{
    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TerrainToolStudio");
            string app = Path.Combine(root, "app");
            Directory.CreateDirectory(app);
            Assembly me = Assembly.GetExecutingAssembly();
            foreach (string name in me.GetManifestResourceNames())
                using (Stream from = me.GetManifestResourceStream(name))
                using (FileStream to = File.Create(Path.Combine(app, name)))
                    from.CopyTo(to);

            string page = Path.Combine(app, "index.html");
            if (Array.IndexOf(args, "--unpack-only") >= 0) return 0;

            string browser = Find("msedge.exe", @"Microsoft\Edge\Application") ?? Find("chrome.exe", @"Google\Chrome\Application");
            if (browser == null)
            {
                MessageBox.Show("Microsoft Edge or Google Chrome was not found, so the editor will open in your default browser.", "Terrain Tool Studio");
                Process.Start(page);
                return 0;
            }
            // its own profile folder keeps autosaves apart from everyday browsing
            string line = "--app=\"" + new Uri(page).AbsoluteUri + "\" --user-data-dir=\"" + Path.Combine(root, "window")
                + "\" --no-first-run --no-default-browser-check --disable-sync --window-size=1600,960";
            Process.Start(new ProcessStartInfo(browser, line) { UseShellExecute = false });
            return 0;
        }
        catch (Exception e)
        {
            MessageBox.Show("The editor could not start.\n\n" + e.Message, "Terrain Tool Studio");
            return 1;
        }
    }

    static string Find(string exe, string folder)
    {
        foreach (RegistryKey hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
            using (RegistryKey key = hive.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe))
            {
                string path = key == null ? null : key.GetValue(null) as string;
                if (path != null && File.Exists(path.Trim('"'))) return path.Trim('"');
            }
        foreach (string variable in new[] { "ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA" })
        {
            string start = Environment.GetEnvironmentVariable(variable);
            if (start == null) continue;
            string path = Path.Combine(start, folder, exe);
            if (File.Exists(path)) return path;
        }
        return null;
    }
}
