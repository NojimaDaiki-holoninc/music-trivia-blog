export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center text-slate-300">
        <h1 className="text-2xl font-semibold mb-2">ページが見つかりません</h1>
        <p className="text-sm text-slate-500">指定されたパスのノートは存在しないようです。</p>
      </div>
    </div>
  );
}

