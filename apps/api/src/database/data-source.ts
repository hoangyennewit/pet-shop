import { DataSource, type DataSourceOptions } from 'typeorm';
import { getEnv } from '../config/env.js';
import { ENTITIES } from './entities.js';
import { MIGRATIONS } from './migrations/index.js';

export function dataSourceOptions(url = getEnv().databaseUrl): DataSourceOptions {
  return { type: 'postgres', url, entities: ENTITIES, migrations: MIGRATIONS, synchronize: false };
}

export const createDataSource = (url?: string): DataSource => new DataSource(dataSourceOptions(url));
