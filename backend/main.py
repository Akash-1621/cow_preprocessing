import os
import zipfile
import shutil
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
import pathlib

app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load YOLO model
model = YOLO('yolo11n.pt') 

UPLOAD_DIR = pathlib.Path("uploads")
PROCESSED_DIR = pathlib.Path("processed")
MAX_IMAGES = 15000

# Simple global progress storage (for local single-user use)
processing_status = {
    "total": 0,
    "current": 0,
    "percent": 0,
    "status": "idle",
    "download_url": None
}

UPLOAD_DIR.mkdir(exist_ok=True)
PROCESSED_DIR.mkdir(exist_ok=True)

@app.get("/status/")
async def get_status():
    return processing_status

@app.post("/process-dataset/")
def process_dataset(
    file: UploadFile = File(...),
    prompt: str = Form(...)
):
    global processing_status
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported.")

    # Reset progress
    processing_status = {"total": 0, "current": 0, "percent": 0, "status": "uploading", "download_url": None}

    # 1. Save uploaded zip
    zip_path = UPLOAD_DIR / file.filename
    with open(zip_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 2. Check file count in ZIP
    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
        image_files = [f for f in zip_ref.namelist() if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        total_files = len(image_files)
        
        if total_files == 0:
            os.remove(zip_path)
            raise HTTPException(status_code=400, detail="No images found in the ZIP. Please ensure your files are .jpg, .jpeg, or .png")
        
        if total_files > MAX_IMAGES:
            os.remove(zip_path)
            raise HTTPException(status_code=400, detail=f"Dataset too large. Max allowed images: {MAX_IMAGES}. Found: {total_files}")
        
        processing_status["total"] = total_files
        processing_status["status"] = "extracting"

        # 3. Extract zip
        extract_path = UPLOAD_DIR / file.filename.replace(".zip", "")
        zip_ref.extractall(extract_path)

    # 4. Process images
    output_path = PROCESSED_DIR / f"cleaned_{file.filename.replace('.zip', '')}"
    if output_path.exists():
        shutil.rmtree(output_path)
    output_path.mkdir(parents=True, exist_ok=True)

    processing_status["status"] = "processing"
    
    delete_multiple = "multiple" in prompt.lower() and ("delete" in prompt.lower() or "remove" in prompt.lower())

    for root, dirs, files in os.walk(extract_path):
        for filename in files:
            try:
                if filename.lower().endswith(('.png', '.jpg', '.jpeg')):
                    img_path = os.path.join(root, filename)
                    
                    # Optimized YOLO prediction (320px for speed)
                    results = model(img_path, imgsz=320, verbose=False)
                    cow_detections = [box for box in results[0].boxes if int(box.cls) == 19]
                    cow_count = len(cow_detections)

                    should_keep = True
                    if delete_multiple and cow_count > 1:
                        should_keep = False
                    elif "single" in prompt.lower() and "delete" in prompt.lower() and cow_count == 1:
                        should_keep = False
                    
                    if should_keep:
                        relative_path = os.path.relpath(root, extract_path)
                        target_dir = output_path / relative_path
                        target_dir.mkdir(parents=True, exist_ok=True)
                        shutil.copy2(img_path, target_dir / filename)

                    # Update progress
                    processing_status["current"] += 1
                    processing_status["percent"] = int((processing_status["current"] / total_files) * 100)
            except Exception as e:
                print(f"Error processing {filename}: {e}")
                continue

    # 5. Zip result
    processing_status["status"] = "zipping"
    result_zip_path = PROCESSED_DIR / f"cleaned_{file.filename}"
    with zipfile.ZipFile(result_zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(output_path):
            for filename in files:
                file_path = os.path.join(root, filename)
                zipf.write(file_path, os.path.relpath(file_path, output_path))

    processing_status["status"] = "complete"
    processing_status["download_url"] = f"/download/{result_zip_path.name}"
    
    return processing_status

@app.get("/download/{filename}")
async def download_file(filename: str):
    file_path = PROCESSED_DIR / filename
    if file_path.exists():
        return FileResponse(file_path, media_type='application/zip', filename=filename)
    raise HTTPException(status_code=404, detail="File not found")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
