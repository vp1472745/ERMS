function Table({ columns = [], data = [], emptyMessage = 'No records found.' }) {
  if (!data.length) {
    return (
      <div className="text-center py-8 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      {/* Mobile App Card List View */}
      <div className="space-y-3 md:hidden">
        {data.map((row, rowIndex) => (
          <div
            key={row._id || rowIndex}
            className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-2"
          >
            {columns.map((col, colIndex) => {
              const content = col.render ? col.render(row) : row[col.key];
              const isActionCol =
                col.header?.toLowerCase() === 'action' ||
                col.header?.toLowerCase() === 'actions';

              if (isActionCol) {
                return (
                  <div
                    key={colIndex}
                    className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2"
                  >
                    {content}
                  </div>
                );
              }

              return (
                <div
                  key={colIndex}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="text-xs font-medium text-slate-500 shrink-0">
                    {col.header}
                  </span>
                  <div className="text-right text-slate-800 font-medium break-words">
                    {content}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className="px-4 py-3 font-semibold whitespace-nowrap">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row, rowIndex) => (
              <tr key={row._id || rowIndex} className="hover:bg-slate-50/70">
                {columns.map((col, colIndex) => (
                  <td key={colIndex} className="px-4 py-3 text-slate-700">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default Table;
