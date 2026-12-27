package com.example.viewertrial

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.DocumentsContract
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.URL
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 내 서재 뷰어 시험 앱.
 * - 고정 주소 https://appassets.androidplatform.net/assets/index.html (바꾸면 책·기록이 안 보임)
 * - 인터넷 권한 없음. CDN 없이 앱 안 파일만 씀
 * - 뒤로가기: 전체화면 해제 -> 시트 닫기 -> 메뉴 닫기 -> 책 닫기 -> 앱 종료
 * - 자동 백업: 웹이 JSON을 넘기면 SAF로 고른 폴더에 파일로 씀 (최근 7개, 앱을 지워도 남음)
 */
class MainActivity : Activity() {

    private lateinit var webView: WebView
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var pendingBackup: String? = null
    private val prefs by lazy { getSharedPreferences("trial", MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            setSupportZoom(false)
        }
        val loader = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                loader.shouldInterceptRequest(request.url)
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    putExtra(Intent.EXTRA_MIME_TYPES, arrayOf(
                        "application/epub+zip", "application/pdf", "text/plain",
                        "font/ttf", "font/otf", "font/woff", "font/woff2",
                        "application/octet-stream"))
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
                return try {
                    @Suppress("DEPRECATION") startActivityForResult(intent, REQ_FILE)
                    true
                } catch (e: Exception) {
                    fileCallback = null
                    false
                }
            }

            override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                if (customView != null) {
                    callback.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                (window.decorView as FrameLayout).addView(view, FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT))
                applyImmersive(true)
            }

            override fun onHideCustomView() = hideCustomView()
        }
        webView.addJavascriptInterface(Bridge(), "AndroidTrial")
        if (savedInstanceState == null) {
            webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    private fun applyImmersive(on: Boolean) {
        val controller = window.insetsController ?: return
        if (on) {
            controller.hide(WindowInsets.Type.systemBars())
            controller.systemBarsBehavior =
                WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } else {
            controller.show(WindowInsets.Type.systemBars())
        }
    }

    private fun hideCustomView() {
        val view = customView ?: return
        (window.decorView as FrameLayout).removeView(view)
        customView = null
        customViewCallback?.onCustomViewHidden()
        customViewCallback = null
        applyImmersive(false)
    }

    @Deprecated("시험 앱: 뒤로가기 규약을 한 곳에서 처리")
    override fun onBackPressed() {
        if (customView != null) {
            hideCustomView()
            return
        }
        webView.evaluateJavascript("(window.__trialBack&&window.__trialBack())?'1':'0'") { result ->
            if (result != "\"1\"") {
                @Suppress("DEPRECATION") super.onBackPressed()
            }
        }
    }

    override fun onPause() {
        super.onPause()
        webView.evaluateJavascript("window.__trialBackup&&window.__trialBackup('pause')", null)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    @Deprecated("파일·폴더 고르기 결과 받기")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQ_FILE -> {
                val callback = fileCallback ?: return
                fileCallback = null
                if (resultCode != RESULT_OK || data == null) {
                    callback.onReceiveValue(null)
                    return
                }
                val uris = mutableListOf<Uri>()
                data.clipData?.let { clip ->
                    for (i in 0 until clip.itemCount) uris.add(clip.getItemAt(i).uri)
                }
                if (uris.isEmpty()) data.data?.let { uris.add(it) }
                callback.onReceiveValue(uris.toTypedArray())
            }
            REQ_TREE -> {
                val uri = data?.data
                if (resultCode == RESULT_OK && uri != null) {
                    contentResolver.takePersistableUriPermission(uri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    prefs.edit().putString(KEY_TREE, uri.toString()).apply()
                    pendingBackup?.let { writeBackup(uri, it) }
                    pendingBackup = null
                } else {
                    pendingBackup = null
                    toast("백업 폴더를 고르지 않아 백업 파일을 쓰지 않았어요")
                }
            }
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun checkUpdate() {
            Thread {
                try {
                    val txt = URL("https://raw.githubusercontent.com/garion1st/viewer-trial/main/update.json").readText()
                    val o = JSONObject(txt)
                    val code = o.getInt("versionCode")
                    val cur = packageManager.getPackageInfo(packageName, 0).longVersionCode.toInt()
                    if (code <= cur) { runOnUiThread { toast("이미 최신 버전이에요") }; return@Thread }
                    runOnUiThread { toast("새 버전을 내려받는 중이에요") }
                    val dir = File(cacheDir, "updates").apply { mkdirs() }
                    val apk = File(dir, "viewer.apk")
                    URL(o.getString("apkUrl")).openStream().use { input -> apk.outputStream().use { input.copyTo(it) } }
                    val uri = FileProvider.getUriForFile(this@MainActivity, "com.example.viewertrial.files", apk)
                    val intent = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(uri, "application/vnd.android.package-archive")
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    runOnUiThread { startActivity(intent) }
                } catch (e: Exception) {
                    runOnUiThread { toast("업데이트 확인 실패: ${e.message}") }
                }
            }.start()
        }

        @JavascriptInterface
        fun saveBackup(json: String) {
            runOnUiThread {
                val saved = prefs.getString(KEY_TREE, null)
                if (saved == null) {
                    pendingBackup = json
                    toast("자동 백업 파일을 둘 폴더를 한 번만 골라 주세요")
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                            Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    }
                    @Suppress("DEPRECATION") startActivityForResult(intent, REQ_TREE)
                } else {
                    writeBackup(Uri.parse(saved), json)
                }
            }
        }
    }

    private fun writeBackup(treeUri: Uri, json: String) {
        Thread {
            try {
                val docId = DocumentsContract.getTreeDocumentId(treeUri)
                val dirUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
                val stamp = SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(Date())
                val fileUri = DocumentsContract.createDocument(
                    contentResolver, dirUri, "application/json",
                    "viewer-backup-$stamp.json")
                    ?: throw IllegalStateException("파일을 만들지 못함")
                contentResolver.openOutputStream(fileUri)?.use { out ->
                    out.write(json.toByteArray(Charsets.UTF_8))
                } ?: throw IllegalStateException("파일을 열지 못함")
                pruneBackups(treeUri, docId)
            } catch (e: Exception) {
                runOnUiThread { toast("자동 백업 실패: ${e.message}") }
            }
        }.start()
    }

    private fun pruneBackups(treeUri: Uri, docId: String) {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, docId)
        val files = mutableListOf<Pair<String, Uri>>()
        contentResolver.query(childrenUri, arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) {
                val id = cursor.getString(0)
                val name = cursor.getString(1) ?: continue
                if (name.startsWith("viewer-backup-") && name.endsWith(".json")) {
                    files.add(name to DocumentsContract.buildDocumentUriUsingTree(treeUri, id))
                }
            }
        }
        files.sortedByDescending { it.first }.drop(7).forEach { (_, uri) ->
            try {
                DocumentsContract.deleteDocument(contentResolver, uri)
            } catch (e: Exception) {
                // 지우기 실패는 백업 자체를 실패로 만들지 않는다
            }
        }
    }

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    companion object {
        private const val REQ_FILE = 1001
        private const val REQ_TREE = 1002
        private const val KEY_TREE = "backupTreeUri"
    }
}
