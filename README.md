# COW Dataset AI Cleaner 🐄

An AI-powered tool to clean your cow datasets using the latest **YOLOv11** object detection model.

## Features
- **Smart Filtering**: Delete images based on the number of cows (e.g., "delete multiple cows").
- **Folder Preservation**: Maintains your exact breed-wise folder structure after cleaning.
- **Modern UI**: Dark-mode, glassmorphic interface with real-time processing feedback.
- **Fast Backend**: Built with FastAPI and latest AI models.

## How to Run

### 1. Prerequisites
- Python 3.8+
- Node.js & npm

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python main.py
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## How to Use
1. **Zip your dataset**: Ensure your dataset is in a `.zip` file (can contain subfolders).
2. **Upload**: Select the zip file in the UI.
3. **Prompt**: Enter your cleaning instruction (e.g., "delete all the images that has multiple cows").
4. **Process & Download**: Click the button, wait for YOLOv11 to analyze, and download the cleaned ZIP.
