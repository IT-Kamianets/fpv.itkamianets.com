package com.aervyx.civil;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.graphics.Color;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.widget.Toast;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private String pendingExport;
    private static final String START = "file:///android_asset/index.html";
    private static final String PAYMENT = "https://www.privat24.ua/send/lcw84";
    private static final int IMPORT = 101, EXPORT = 102, LIMIT = 100000;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) pendingExport = state.getString("pending_export");
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(15,19,23));
        web.setFitsSystemWindows(true);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowFileAccessFromFileURLs(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.getSettings().setUserAgentString(web.getSettings().getUserAgentString()+" AervyxCivil/52");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.isForMainFrame() || handle(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return handle(Uri.parse(url));
            }
        });
        setContentView(web);
        web.loadUrl(START);
    }

    private boolean handle(Uri uri) {
        String s = uri.toString();
        if (s.equals(START) || s.startsWith(START+"#")) return false;
        if (s.equals(PAYMENT)) {
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
            catch (android.content.ActivityNotFoundException ex) { toast("Не знайдено браузера"); }
        } else if ("aervyx".equals(uri.getScheme()) && "backup".equals(uri.getHost())) {
            if ("/import".equals(uri.getPath()) && uri.getQuery()==null) {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.setType("*/*");
                i.addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(i,IMPORT); }
                catch (android.content.ActivityNotFoundException ex) { toast("Не знайдено вибору файлів"); }
            } else if ("/export".equals(uri.getPath()) && s.length()<=LIMIT*3) {
                String data = uri.getQueryParameter("data");
                try {
                    if (data == null || data.getBytes(StandardCharsets.UTF_8).length>LIMIT) throw new Exception();
                    if (new JSONObject(data).optJSONArray("done")==null) throw new Exception();
                    pendingExport = data;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.setType("application/json");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.putExtra(Intent.EXTRA_TITLE,"aervyx-civil-progress.json");
                    startActivityForResult(i,EXPORT);
                } catch (Exception ex) { pendingExport = null; toast("Не вдалося підготувати резервну копію"); }
            }
        }
        return true;
    }
    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putString("pending_export",pendingExport);
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (result!=RESULT_OK || data==null || data.getData()==null) {
            if(request==EXPORT) pendingExport=null;
            return;
        }
        Uri uri=data.getData();
        try {
            if(request==EXPORT && pendingExport!=null) {
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")) {
                    if(out==null) throw new Exception();
                    out.write(pendingExport.getBytes(StandardCharsets.UTF_8));
                }
                pendingExport=null; toast("Резервну копію збережено");
            } else if(request==IMPORT) {
                String text;
                try(InputStream in=getContentResolver().openInputStream(uri); ByteArrayOutputStream buf=new ByteArrayOutputStream()) {
                    if(in==null) throw new Exception();
                    byte[] chunk=new byte[4096]; int n;
                    while((n=in.read(chunk))!=-1) { if(buf.size()+n>LIMIT) throw new Exception(); buf.write(chunk,0,n); }
                    text=new String(buf.toByteArray(),StandardCharsets.UTF_8);
                }
                if(new JSONObject(text).optJSONArray("done")==null) throw new Exception();
                web.evaluateJavascript("importNativeBackup("+JSONObject.quote(text)+")",null);
            }
        } catch(Exception ex) { pendingExport=null; toast("Не вдалося обробити файл"); }
    }
    private void toast(String text) { Toast.makeText(this,text,Toast.LENGTH_SHORT).show(); }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
