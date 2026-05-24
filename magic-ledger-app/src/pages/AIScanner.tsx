import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../utils/api';
import { ArrowLeft, Upload, Loader2 } from 'lucide-react';

const AIScanner = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  
  // OCR Results
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [desc, setDesc] = useState('Receipt');
  const [isPublic, setIsPublic] = useState(true);
  const [rawText, setRawText] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    // Upload & OCR
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiFetch('/ocr/upload', {
        method: 'POST',
        // apiFetch will not set Content-Type so browser can set boundary
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.amount) setAmount(data.amount);
        if (data.date) setDate(data.date);
        setRawText(data.raw_text_preview || 'No text recognized');
      } else {
        alert('OCR failed to process image');
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading image');
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!amount) {
      alert('Please enter an amount');
      return;
    }
    
    const res = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        amount: parseFloat(amount),
        description: desc,
        date: date || new Date().toISOString().split('T')[0],
        category: 'OCR',
        is_public: isPublic
      }),
    });

    if (res.ok) {
      navigate('/dashboard');
    } else {
      alert('Failed to save transaction');
    }
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 pb-20 shadow-xl overflow-y-auto">
      <header className="bg-white p-4 flex items-center gap-4 shadow-sm">
        <button onClick={() => navigate('/dashboard')}><ArrowLeft size={24} /></button>
        <h1 className="text-lg font-bold">AI Scanner</h1>
      </header>

      <div className="p-4 space-y-4">
        {!preview ? (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-xl p-12 flex flex-col items-center justify-center bg-white cursor-pointer hover:bg-gray-50"
          >
            <Upload size={48} className="text-blue-500 mb-4" />
            <p className="font-semibold">Tap to upload receipt</p>
            <p className="text-xs text-gray-400 mt-2">JPG, PNG supported</p>
          </div>
        ) : (
          <div className="relative">
            <img src={preview} alt="Receipt Preview" className="w-full h-48 object-cover rounded-xl" />
            <button 
              onClick={() => { setPreview(null); setAmount(''); setDate(''); }}
              className="absolute top-2 right-2 bg-black/50 text-white px-3 py-1 rounded-full text-xs"
            >
              Retake
            </button>
          </div>
        )}

        <input 
          type="file" 
          accept="image/*" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileChange}
        />

        {loading && (
          <div className="flex items-center justify-center p-8 text-blue-600">
            <Loader2 className="animate-spin mr-2" /> Processing OCR...
          </div>
        )}

        {preview && !loading && (
          <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
            <div>
              <label className="text-xs text-gray-500 font-bold uppercase">Amount</label>
              <input 
                type="text" 
                className="w-full border-b text-xl font-bold p-2 focus:outline-none focus:border-blue-500" 
                value={amount} 
                onChange={e => setAmount(e.target.value)} 
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-bold uppercase">Date</label>
              <input 
                type="date" 
                className="w-full border-b p-2 focus:outline-none focus:border-blue-500" 
                value={date} 
                onChange={e => setDate(e.target.value)} 
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 font-bold uppercase">Description</label>
              <input 
                type="text" 
                className="w-full border-b p-2 focus:outline-none focus:border-blue-500" 
                value={desc} 
                onChange={e => setDesc(e.target.value)} 
              />
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="font-semibold text-sm">Visibility</span>
              <button 
                onClick={() => setIsPublic(!isPublic)}
                className={`px-4 py-1.5 rounded-full font-bold text-xs ${isPublic ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}
              >
                {isPublic ? 'Public' : 'Private'}
              </button>
            </div>
            
            <div className="pt-4 border-t mt-4">
              <p className="text-xs text-gray-400 mb-1">OCR Raw Text Preview:</p>
              <p className="text-xs bg-gray-100 p-2 rounded max-h-20 overflow-y-auto">{rawText}</p>
            </div>

            <button 
              onClick={handleSave} 
              className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold mt-4"
            >
              Confirm & Save
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIScanner;