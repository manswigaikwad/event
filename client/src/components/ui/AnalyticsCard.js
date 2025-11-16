import React from 'react';
import { BarChart2 } from 'lucide-react';

const Sparkline = ({ values = [] }) => {
  const width = 140;
  const height = 40;
  const max = Math.max(...values, 1);
  const barWidth = Math.floor(width / values.length);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {values.map((v, i) => {
        const h = Math.round((v / max) * (height - 6));
        const x = i * barWidth + 2;
        const y = height - h - 2;
        return (
          <rect key={i} x={x} y={y} width={barWidth - 4} height={h} rx="3" className="fill-primary-500/70" />
        );
      })}
    </svg>
  );
};

const AnalyticsCard = ({ title = 'Analytics', subtitle = 'Track views, conversions and sales', views = 0, conversions = 0, revenue = 0, trend = [] }) => {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 flex items-center">
      <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mr-4">
        <BarChart2 className="w-6 h-6" />
      </div>
      <div className="flex-1">
        <div className="font-semibold text-gray-900">{title}</div>
        <div className="text-sm text-gray-500">{subtitle}</div>
        <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-gray-500">Views</div>
            <div className="font-semibold">{views.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-gray-500">Conversions</div>
            <div className="font-semibold">{conversions.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div className="text-gray-500">Revenue</div>
            <div className="font-semibold">₹{Number(revenue).toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>
      <div className="ml-4 hidden sm:block">
        <Sparkline values={trend.length ? trend : [5,8,6,10,12,9,15,18,14,20]} />
      </div>
    </div>
  );
};

export default AnalyticsCard;
