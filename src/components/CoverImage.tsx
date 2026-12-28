import React, { useEffect, useState } from 'react';
import {
  CoverDescriptor,
  getPreferredCoverUrl,
  getProceduralCoverDataUrl,
  subscribeCoverUpdates,
} from '../utils/coverArt';

interface CoverImageProps {
  descriptor: CoverDescriptor;
  alt: string;
  className?: string;
}

export const CoverImage: React.FC<CoverImageProps> = ({ descriptor, alt, className = '' }) => {
  const [version, setVersion] = useState(0);
  const [failedOfficial, setFailedOfficial] = useState(false);

  useEffect(() => {
    setFailedOfficial(false);
  }, [descriptor.key, version]);

  useEffect(() => {
    return subscribeCoverUpdates(() => setVersion((v) => v + 1));
  }, []);

  const src = failedOfficial
    ? getProceduralCoverDataUrl(descriptor)
    : getPreferredCoverUrl(descriptor);

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (!failedOfficial) setFailedOfficial(true);
      }}
      className={`object-cover ${className}`}
    />
  );
};
