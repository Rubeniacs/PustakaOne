package id.pustakaone.app;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeler;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import java.util.List;

@CapacitorPlugin(name = "ObjectDetector")
public class ObjectDetectorPlugin extends Plugin {

    private ImageLabeler labeler;
    private TextRecognizer textRecognizer;

    @Override
    public void load() {
        ImageLabelerOptions labelOptions = new ImageLabelerOptions.Builder()
                .setConfidenceThreshold(0.45f)
                .build();
        labeler = ImageLabeling.getClient(labelOptions);
        textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
    }

    @PluginMethod
    public void analyzeImage(PluginCall call) {
        String dataUrl = call.getString("base64");
        if (dataUrl == null || dataUrl.trim().isEmpty()) {
            call.reject("Data gambar kosong.");
            return;
        }

        try {
            String cleanBase64 = dataUrl;
            int commaIdx = cleanBase64.indexOf(',');
            if (commaIdx >= 0) {
                cleanBase64 = cleanBase64.substring(commaIdx + 1);
            }
            byte[] decodedBytes = Base64.decode(cleanBase64, Base64.DEFAULT);

            BitmapFactory.Options boundsOpts = new BitmapFactory.Options();
            boundsOpts.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(decodedBytes, 0, decodedBytes.length, boundsOpts);

            int sampleSize = 1;
            int maxDim = Math.max(boundsOpts.outWidth, boundsOpts.outHeight);
            while (maxDim / sampleSize > 1280) {
                sampleSize *= 2;
            }

            BitmapFactory.Options decodeOpts = new BitmapFactory.Options();
            decodeOpts.inSampleSize = sampleSize;
            Bitmap bitmap = BitmapFactory.decodeByteArray(decodedBytes, 0, decodedBytes.length, decodeOpts);

            if (bitmap == null) {
                call.reject("Gagal membaca format gambar.");
                return;
            }

            InputImage inputImage = InputImage.fromBitmap(bitmap, 0);
            Task<List<ImageLabel>> labelTask = labeler.process(inputImage);
            Task<Text> textTask = textRecognizer.process(inputImage);

            Tasks.whenAllComplete(labelTask, textTask)
                    .addOnSuccessListener(tasks -> {
                        JSArray labelsArray = new JSArray();
                        if (labelTask.isSuccessful() && labelTask.getResult() != null) {
                            for (ImageLabel label : labelTask.getResult()) {
                                JSObject item = new JSObject();
                                item.put("text", label.getText());
                                item.put("confidence", Math.round(label.getConfidence() * 1000.0) / 1000.0);
                                labelsArray.put(item);
                            }
                        }

                        String recognizedText = "";
                        int blockCount = 0;
                        if (textTask.isSuccessful() && textTask.getResult() != null) {
                            Text textResult = textTask.getResult();
                            recognizedText = textResult.getText() != null ? textResult.getText() : "";
                            blockCount = textResult.getTextBlocks().size();
                        }

                        JSObject ret = new JSObject();
                        ret.put("labels", labelsArray);
                        ret.put("recognizedText", recognizedText);
                        ret.put("textBlockCount", blockCount);
                        ret.put("width", bitmap.getWidth());
                        ret.put("height", bitmap.getHeight());
                        bitmap.recycle();
                        call.resolve(ret);
                    })
                    .addOnFailureListener(e -> {
                        bitmap.recycle();
                        call.reject("Gagal mendeteksi objek: " + e.getMessage());
                    });
        } catch (Exception ex) {
            call.reject("Gagal memproses foto: " + ex.getMessage());
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (labeler != null) {
            labeler.close();
        }
        if (textRecognizer != null) {
            textRecognizer.close();
        }
        super.handleOnDestroy();
    }
}
