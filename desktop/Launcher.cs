using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class Launcher
{
    private const string Site = "https://fpv.itkamianets.com/";

    [STAThread]
    private static void Main()
    {
        try
        {
            string[] roots = {
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
            };
            string[] browsers = {
                @"Microsoft\Edge\Application\msedge.exe",
                @"Google\Chrome\Application\chrome.exe"
            };
            foreach (string browser in browsers)
            {
                foreach (string root in roots)
                {
                    if (String.IsNullOrEmpty(root)) continue;
                    string path = Path.Combine(root, browser);
                    if (!File.Exists(path)) continue;
                    try
                    {
                        Process.Start(path, "--app=" + Site);
                        return;
                    }
                    catch { /* Try the next installed browser. */ }
                }
            }
            Process.Start(new ProcessStartInfo(Site) { UseShellExecute = true });
        }
        catch (Exception ex)
        {
            MessageBox.Show("Cannot open the website: " + ex.Message,
                "AERONIX", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
