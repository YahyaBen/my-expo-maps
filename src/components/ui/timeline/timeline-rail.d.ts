import type { ReactElement } from 'react';

export interface TimelineRailProps {
  children: ReactElement;
  color?: string;
  width: number;
  start: number;
  top: number;
  height?: number;
}

export declare function TimelineRail(props: Readonly<TimelineRailProps>): ReactElement;
