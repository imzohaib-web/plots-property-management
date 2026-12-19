import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Eye,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { CategoryChips } from './CategoryChips';
import {
  formatMarla,
  formatPriceCompact,
  formatPriceExact,
  formatRoadWidth,
  getProjectName,
} from '../../utils/plotFormatters';

function SortableHeader({ field, label, sortBy, sortOrder, onSort, className = '' }) {
  const isActive = sortBy === field;
  const Icon = !isActive ? ChevronsUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = isActive
    ? sortOrder === 'asc'
      ? 'ascending'
      : 'descending'
    : 'none';

  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 whitespace-nowrap transition hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
          isActive ? 'text-slate-800' : ''
        }`}
      >
        {label}
        <Icon
          className={`h-3 w-3 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function MutedValue({ children }) {
  return <span className="text-slate-400">{children}</span>;
}

export function PlotTable({ plots = [], sortBy, sortOrder, onSort, onView }) {
  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <SortableHeader
              field="plotNumber"
              label="Plot No."
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap py-2.5 pl-5 pr-3"
            />
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Project
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Block
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Sector
            </th>
            <SortableHeader
              field="sizeMarla"
              label="Size"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap px-3 py-2.5"
            />
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Area Type
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Categories / Features
            </th>
            <SortableHeader
              field="roadWidth"
              label="Road Width"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap px-3 py-2.5"
            />
            <SortableHeader
              field="demandPrice"
              label="Demand Price"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
              className="whitespace-nowrap px-3 py-2.5 text-right"
            />
            <th scope="col" className="whitespace-nowrap px-3 py-2.5">
              Status
            </th>
            <th scope="col" className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {plots.map((plot) => {
            const projectName = getProjectName(plot.projectId);
            const demandPrice = formatPriceCompact(plot.demandPrice);
            const demandPriceExact = formatPriceExact(plot.demandPrice);
            const soldPrice = formatPriceCompact(plot.soldPrice);

            return (
              <tr
                key={plot._id}
                onClick={() => onView(plot)}
                className="cursor-pointer transition-colors hover:bg-slate-50/70"
              >
                <td className="whitespace-nowrap py-2.5 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onView(plot);
                    }}
                    className="rounded font-semibold text-slate-900 transition hover:text-indigo-700 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    title="Open plot details"
                  >
                    {plot.plotNumber}
                  </button>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={`block max-w-[150px] truncate ${
                      projectName === 'Unspecified'
                        ? 'text-slate-400'
                        : 'font-medium text-slate-700'
                    }`}
                    title={projectName}
                  >
                    {projectName}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  {plot.block ? (
                    <span className="block max-w-[90px] truncate text-slate-600" title={plot.block}>
                      {plot.block}
                    </span>
                  ) : (
                    <MutedValue>Unspecified</MutedValue>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  {plot.sector ? (
                    <span className="text-slate-600">{plot.sector}</span>
                  ) : (
                    <MutedValue>Unspecified</MutedValue>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 tabular-nums">
                  {plot.sizeMarla === null || plot.sizeMarla === undefined ? (
                    <MutedValue>Unspecified</MutedValue>
                  ) : (
                    formatMarla(plot.sizeMarla)
                  )}
                </td>
                <td className="px-3 py-2.5">
                  {plot.areaType ? (
                    <span className="block max-w-[120px] truncate text-slate-600" title={plot.areaType}>
                      {plot.areaType}
                    </span>
                  ) : (
                    <MutedValue>Unspecified</MutedValue>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <CategoryChips categories={plot.categories} max={2} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 tabular-nums">
                  {plot.roadWidth === null || plot.roadWidth === undefined ? (
                    <MutedValue>Unspecified</MutedValue>
                  ) : (
                    formatRoadWidth(plot.roadWidth)
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {demandPrice ? (
                    <span
                      className="font-medium text-slate-900 tabular-nums"
                      title={demandPriceExact}
                    >
                      {demandPrice}
                    </span>
                  ) : (
                    <MutedValue>Unspecified</MutedValue>
                  )}
                  {plot.status === 'Sold' && soldPrice && (
                    <span
                      className="mt-0.5 block text-[10px] text-slate-400 tabular-nums"
                      title={formatPriceExact(plot.soldPrice)}
                    >
                      Sold: {soldPrice}
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge status={plot.status} />
                </td>
                <td className="py-2.5 pl-3 pr-5 text-right">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onView(plot);
                    }}
                    className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
                    aria-label={`View details for plot ${plot.plotNumber}`}
                    title="View plot details"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
