'use client';

import { useCallback, useRef, useState } from 'react';
import { getApiErrorMessage, isJsonObject } from '@/lib/api-response';

export function useMediaVideoViews() {
  const trackedViews = useRef(new Set<string>());
  const [viewCounts, setViewCounts] = useState<Record<string, number>>({});

  const recordVideoView = useCallback(async (mediaId: string) => {
    if (trackedViews.current.has(mediaId)) return;
    trackedViews.current.add(mediaId);

    try {
      const response = await fetch(`/api/media/${mediaId}/views`, { method: 'POST' });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(getApiErrorMessage(result, 'Failed to record video view'));
      }
      if (!isJsonObject(result) || typeof result.viewCount !== 'number') {
        throw new Error('The video view response was invalid.');
      }

      const viewCount = result.viewCount;
      setViewCounts((current) => ({ ...current, [mediaId]: viewCount }));
    } catch (error) {
      trackedViews.current.delete(mediaId);
      console.error('Failed to record video view:', error);
    }
  }, []);

  return { viewCounts, recordVideoView };
}
