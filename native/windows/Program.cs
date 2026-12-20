using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Aervyx.Academy;

internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new AcademyWindow());
    }
}

internal sealed class AcademyWindow : Form
{
    private const string Host = "appassets.aervyx.local";
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    public AcademyWindow()
    {
        Text = "AERVYX 2.0 • FPV Drone Academy";
        Width = 1360;
        Height = 850;
        MinimumSize = new Size(650, 480);
        BackColor = Color.FromArgb(11,16,24);
        Controls.Add(web);
        Shown += async (_, _) => await InitializeAsync();
    }

    private static bool IsLocal(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
        uri.Scheme == "https" && uri.Host == Host;

    private async Task InitializeAsync()
    {
        try
        {
            var folder = Path.Combine(AppContext.BaseDirectory, "web");
            if (!File.Exists(Path.Combine(folder, "index.html")))
                throw new FileNotFoundException("Відсутня папка web поруч із програмою.");
            var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "AERVYX", "Academy", "WebView2");
            var environment = await CoreWebView2Environment.CreateAsync(null, data);
            await web.EnsureCoreWebView2Async(environment);
            var core = web.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.SetVirtualHostNameToFolderMapping(Host, folder, CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting += (_, e) => { if (!IsLocal(e.Uri)) e.Cancel = true; };
            core.NewWindowRequested += (_, e) => { e.Handled = true; };
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) =>
            {
                if (!IsLocal(e.Request.Uri))
                    e.Response = environment.CreateWebResourceResponse(
                        new MemoryStream(), 403, "Blocked", "Content-Type: text/plain");
            };
            core.Navigate("https://" + Host + "/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, "Не вдалося відкрити академію. Перевірте файли застосунку та Microsoft Edge WebView2 Runtime.\n\n" + ex.Message,
                "AERVYX", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }
}
