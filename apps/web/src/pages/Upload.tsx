import { useState, useRef } from 'react';
import { api } from '../lib/api';

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.type === 'application/pdf') setFile(f);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    try {
      const res = await api.uploadLaporan(file, tanggal);
      setResult(res);
    } catch (err: any) {
      setResult({ status: 'failed', error: err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-xl font-medium text-primary-700">Upload Laporan PDF</h2>

      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
          dragOver ? 'border-primary-500 bg-primary-100' : 'border-neutral-300 hover:border-primary-400'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <p className="text-neutral-500 text-sm">
          {file ? file.name : 'Seret & lepas file PDF di sini, atau klik untuk memilih'}
        </p>
      </div>

      <div>
        <label className="block text-sm text-neutral-500 mb-1">Tanggal Laporan</label>
        <input
          type="date"
          className="border border-neutral-200 rounded-lg px-3 py-1.5 text-sm w-full"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
        />
      </div>

      <button
        className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
        disabled={!file || uploading}
        onClick={handleUpload}
      >
        {uploading ? 'Mengekstrak data...' : 'Upload & Ekstrak'}
      </button>

      {result && (
        <div
          className={`border rounded-lg p-4 text-sm ${
            result.status === 'success'
              ? 'border-green-200 bg-green-50 text-green-800'
              : result.status === 'failed'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-yellow-200 bg-yellow-50 text-yellow-800'
          }`}
        >
          <p className="font-medium mb-2">
            {result.status === 'success'
              ? 'Berhasil disimpan'
              : result.status === 'failed'
                ? 'Gagal — perlu input manual'
                : result.status}
          </p>
          {result.error && <p className="text-xs mt-1">{result.error}</p>}
          {result.data && (
            <pre className="text-xs mt-2 overflow-auto max-h-40">
              {JSON.stringify(result.data, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
