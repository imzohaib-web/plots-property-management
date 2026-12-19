import React from 'react';

/**
 * Compact category/feature chips that truncate long values without breaking
 * table or card layouts.
 */
export function CategoryChips({ categories = [], max = 2 }) {
  const values = (Array.isArray(categories) ? categories : []).filter(
    (category) => typeof category === 'string' && category.trim() !== ''
  );

  if (values.length === 0) {
    return <span className="text-slate-400">Unspecified</span>;
  }

  const visible = values.slice(0, max);
  const remaining = values.length - visible.length;

  return (
    <span className="flex max-w-full flex-wrap items-center gap-1">
      {visible.map((category) => (
        <span
          key={category}
          title={category}
          className="inline-block max-w-[110px] truncate rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
        >
          {category}
        </span>
      ))}
      {remaining > 0 && (
        <span
          title={values.join(', ')}
          className="inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
        >
          +{remaining}
        </span>
      )}
    </span>
  );
}
