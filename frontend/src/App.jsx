import React, { useState, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Trash2, Download, CheckCircle, Loader2, Info, Image as ImageIcon } from 'lucide-react';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [file, setFile] = useState(null);
  const [prompt, setPrompt] = useState('delete all the images that has multiple cows');
  const [loading, setLoading] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setDownloadUrl(null);
      setMessage('');
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    setLoading(true);
    setDownloadUrl(null);
    setMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('prompt', prompt);

    try {
      const response = await axios.post(`${API_BASE_URL}/process-dataset/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDownloadUrl(`${API_BASE_URL}${response.data.download_url}`);
      setMessage(response.data.message);
    } catch (err) {
      console.error(err);
      setMessage('Error processing dataset. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <div className="glow-bg" />
      
      <main className="container mx-auto px-4 py-12 min-h-screen flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel w-full max-w-2xl p-8"
        >
          <header className="mb-8 text-center">
            <h1 className="text-4xl font-bold tracking-tight mb-2 flex items-center justify-center gap-3">
              <ImageIcon className="text-blue-400" size={36} />
              COW AI Cleaner
            </h1>
            <p className="text-blue-200 opacity-70">
              Clean your datasets using advanced YOLOv11 Computer Vision
            </p>
          </header>

          <section className="space-y-6">
            {/* Upload Section */}
            <div 
              className="upload-zone cursor-pointer"
              onClick={() => fileInputRef.current.click()}
            >
              <input 
                type="file" 
                hidden 
                accept=".zip" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
              />
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle className="text-green-400" />
                  <span className="font-medium">{file.name}</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="p-1 hover:bg-white/10 rounded-full text-red-400"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex justify-center">
                    <Upload className="text-blue-400 mb-2" size={48} />
                  </div>
                  <p className="text-lg font-medium">Drop your zipped dataset here</p>
                  <p className="text-sm opacity-50">Upload a .zip folder containing your breed images</p>
                </div>
              )}
            </div>

            {/* Prompt Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold opacity-70 flex items-center gap-2">
                  Action Prompt
                </label>
                <div className="group relative">
                  <Info size={16} className="opacity-40" />
                  <div className="absolute bottom-full right-0 mb-2 w-64 p-2 bg-slate-900 border border-slate-700 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    Currently unterstützt: "delete multiple cows" or "remove multiple cows". AI counts cows in each image.
                  </div>
                </div>
              </div>
              <input 
                type="text" 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., delete all images with multiple cows"
              />
            </div>

            {/* Execution */}
            <div className="pt-4">
              <button 
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
                disabled={!file || loading}
                onClick={handleProcess}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Analyzing with YOLOv11...
                  </<>
                ) : (
                  <>
                    <CheckCircle size={20} />
                    Process & Clean Dataset
                  </<>
                )}
              </button>
            </div>

            {/* Success Results */}
            <AnimatePresence>
              {downloadUrl && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-400 font-semibold mb-1">Success!</p>
                      <p className="text-xs text-green-200/60">Filtered and zipped. Original structure preserved.</p>
                    </div>
                    <a 
                      href={downloadUrl} 
                      className="bg-green-500 hover:bg-green-600 text-white p-3 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Download size={20} />
                      Download Cleaned ZIP
                    </a>
                  </div>
                </motion.div>
              )}

              {message && !downloadUrl && (
                <motion.div 
                   initial={{ opacity: 0 }}
                   animate={{ opacity: 1 }}
                   className="text-center text-sm opacity-60"
                >
                  {message}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </motion.div>

        {/* Info footer */}
        <div className="mt-8 text-center text-xs opacity-30 flex items-center justify-center gap-4">
          <span>Powered by YOLOv11</span>
          <span>•</span>
          <span>FastAPI</span>
          <span>•</span>
          <span>Vite + React</span>
        </div>
      </main>
    </div>
  );
}

export default App;
