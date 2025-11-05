export interface StatsData {
  totalRequests: number;
  rateLimitedRequests: number;
  topPaths: PathStat[];
  topIps: IpStat[];
  uptime: number;
  timestamp: Date;
}

export interface PathStat {
  path: string;
  count: number;
}

export interface IpStat {
  ip: string;
  count: number;
}
