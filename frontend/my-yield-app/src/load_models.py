from huggingface_hub import hf_hub_download
import joblib  # or torch, keras, etc. depending on your model type

# Model 1
model1_path = hf_hub_download(
    repo_id="Kushal796/crop_yield_prediction_model",
    filename="crop_yield_model.pkl"
)
model1 = joblib.load(model1_path)

# Model 2
model2_path = hf_hub_download(
    repo_id="Kushal796/label_encoders",
    filename="label_encoders.pkl"
)
model2 = joblib.load(model2_path)
