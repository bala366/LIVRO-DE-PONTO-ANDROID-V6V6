package br.com.livroponto.tablet;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.print.PrintManager;
import android.util.AtomicFile;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
public final class MainActivity extends Activity {
 private WebView web;
 private String pending;
 private static final String ROOT="https://ponto.invalid/";
 private static final int LIMIT=32*1024*1024;
 @Override protected void onCreate(Bundle saved){
  super.onCreate(saved);
  web=new WebView(this);
  web.setBackgroundColor(0xff07131f);
  web.setOnApplyWindowInsetsListener((v,w)->{
   v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;
  });
  setContentView(web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(url.startsWith(ROOT)){
     String path=url.substring(ROOT.length());
     if(path.matches("index[.]html|app[.]js|mobile[.]js|styles[.]css")){
      String type=path.endsWith("js")?"application/javascript":path.endsWith("css")?"text/css":"text/html";
      try{return new WebResourceResponse(type,"UTF-8",getAssets().open(path));}catch(IOException ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  web.addJavascriptInterface(new Bridge(),"Ponto");
  web.loadUrl(ROOT+"index.html");
 }
 private String read(InputStream in)throws IOException{
  try(InputStream src=in;ByteArrayOutputStream buf=new ByteArrayOutputStream()){
   if(src==null)throw new IOException();
   byte[] b=new byte[8192];int n;
   while((n=src.read(b))!=-1){if(buf.size()+n>LIMIT)throw new IOException();buf.write(b,0,n);}
   return buf.toString("UTF-8");
  }
 }
 private AtomicFile db(boolean previous){return new AtomicFile(new File(getFilesDir(),previous?"anterior.json":"ponto.json"));}
 private void notifyUser(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();}
 public final class Bridge{
  @JavascriptInterface public synchronized String load(boolean prev){
   AtomicFile file=db(prev);
   try{return read(file.openRead());}catch(FileNotFoundException e){return file.getBaseFile().exists()?"ERROR":"";}catch(Exception e){return "ERROR";}
  }
  @JavascriptInterface public synchronized boolean save(String json,boolean prev){
   AtomicFile file=db(prev);FileOutputStream stream=null;
   try{
    byte[] bytes=json.getBytes(StandardCharsets.UTF_8);
    if(bytes.length>LIMIT)return false;
    new JSONObject(json);
    stream=file.startWrite();stream.write(bytes);file.finishWrite(stream);return true;
   }catch(Exception e){if(stream!=null)file.failWrite(stream);return false;}
  }
  @JavascriptInterface public void exportFile(String text,boolean csv){
   runOnUiThread(()->{
    pending=text;
    Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
     .setType(csv?"text/csv":"application/json").putExtra(Intent.EXTRA_TITLE,"LivroPonto-"+System.currentTimeMillis()+(csv?".csv":".json"));
    try{startActivityForResult(i,1);}catch(Exception e){pending=null;notifyUser("Não foi possível abrir o seletor de arquivos.");}
   });
  }
  @JavascriptInterface public void importFile(){
   runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2);}
   catch(Exception e){notifyUser("Seletor de arquivos indisponível.");}});
  }
  @JavascriptInterface public void printReport(){
   runOnUiThread(()->{try{((PrintManager)getSystemService(PRINT_SERVICE)).print("Livro de Ponto",web.createPrintDocumentAdapter("Relatorio"),null);}
   catch(Exception e){notifyUser("Impressão indisponível neste aparelho.");}});
  }
 }
 @Override protected void onActivityResult(int code,int result,Intent intent){
  super.onActivityResult(code,result,intent);
  if(result!=RESULT_OK||intent==null||intent.getData()==null){pending=null;return;}
  try{
   if(code==1){
    if(pending==null)throw new IOException();
    try(OutputStream out=getContentResolver().openOutputStream(intent.getData(),"wt")){out.write(pending.getBytes(StandardCharsets.UTF_8));}
    notifyUser("Arquivo salvo.");
   }else if(code==2){
    String raw=read(getContentResolver().openInputStream(intent.getData()));
    web.evaluateJavascript("receiveBackup("+JSONObject.quote(raw)+")",null);
   }
  }catch(Exception e){notifyUser("Falha no arquivo. Confira o espaço e tente novamente.");}
  finally{pending=null;}
 }
 @Override public void onBackPressed(){web.evaluateJavascript("mobileBack()",r->{if(!"true".equals(r))moveTaskToBack(true);});}
}
