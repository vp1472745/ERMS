function Loader({ text = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
      <div className="w-7 h-7 border-3 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export default Loader;

