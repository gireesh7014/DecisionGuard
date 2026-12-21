import { compare } from '../src/compare'
import { FACT, RULE } from '../src/templates'
import { tableDoc } from './tableDoc'

function example(name: string, id: string, subject: string, attribute: string,
  limit: string, unit: string, planned: string, plannedUnit = unit) {
  return {
    name, rule: [id, 'approved', subject, attribute, unit === 'region' ? 'in' : '<=', limit, unit],
    fact: [id, subject, attribute, planned, plannedUnit],
  }
}
export const examples = [
  example('Customer exports', 'DATA-04', 'customer_export', 'retention', '14', 'days', '30'),
  example('API response timeout', 'API-02', 'report_api', 'timeout', '2', 'hours', '3'),
  example('Database backups', 'DB-03', 'database_backup', 'retention', '30', 'days', '720', 'hours'),
  example('Data residency', 'DATA-05', 'customer_export', 'storage_region', 'eu-west-1,eu-north-1', 'region', 'us-east-1'),
  example('Temporary files', 'TEMP-01', 'temporary_file', 'retention', '24', 'hours', ''),
]

// Isolated examples use the real ADF parser and comparison logic, with no Forge client.
export function checkExample({ name, fact, rule }: typeof examples[number]) {
  const record = { id: '1', title: name, url: '' }
  return compare({ ...record, project: { id: '1', key: 'SAMPLE', name: 'Examples' }, key: 'SAMPLE-1',
    updated: '', doc: tableDoc(FACT, [fact]) },
    { ...record, version: 1, doc: tableDoc(RULE, [rule], 'Approved decisions') }, rule[0])
}
