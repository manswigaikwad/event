import React from 'react';

const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
);

export const CardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-sm p-6">
    <div className="h-48 bg-gray-200 rounded-xl mb-4 animate-pulse" />
    <div className="h-5 w-2/3 bg-gray-200 rounded mb-2 animate-pulse" />
    <div className="h-4 w-1/2 bg-gray-200 rounded mb-4 animate-pulse" />
    <div className="h-4 w-1/3 bg-gray-200 rounded animate-pulse" />
  </div>
);

export default Skeleton;
