import SnowflakeId from 'snowflake-id';

const snowflake = new SnowflakeId({
  // 分布式ID，用于区分不同的节点
  mid: Number(process.env.SNOWFLASK_WORKER_ID ?? 1),
  offset: Number(process.env.SNOWFLAKE_OFFSET ?? 1704067200000)
});

export function nextSnowFlakeId(): string {
  return snowflake.generate();
}