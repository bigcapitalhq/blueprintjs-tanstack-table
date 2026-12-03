import type { Meta, StoryObj } from '@storybook/react';
import { Button, Checkbox, HTMLSelect, InputGroup, TextArea } from '@blueprintjs/core';
import { createColumnHelper } from '@tanstack/react-table';
import { useCallback, useMemo, useState } from 'react';
import type { BP_TableFeatures } from '../types.ts';
import { BP_Table } from './BP_Table.tsx';
import { BP_EditableCell } from './body/BP_EditableCell.tsx';
import './BP_Table.stories.css';

type Employee = {
  id: string;
  name: string;
  role: string;
  hours: number;
  startDate: string;
  active: boolean;
  notes: string;
};

const employees: Employee[] = [
  { id: 'E001', name: 'Ada Lovelace', role: 'Engineer', hours: 32, startDate: '2026-01-12', active: true, notes: 'Works remotely' },
  { id: 'E002', name: 'Grace Hopper', role: 'Manager', hours: 40, startDate: '2026-02-02', active: true, notes: '' },
  { id: 'E003', name: 'Alan Turing', role: 'Analyst', hours: 24, startDate: '2026-03-16', active: false, notes: 'On leave' },
];
const helper = createColumnHelper<BP_TableFeatures, Employee>();
const roles = ['Engineer', 'Designer', 'Manager', 'Analyst'];
const defaultColumn = { meta: { verticalAlign: 'middle' } } as const;

type DemoProps = { frozenAndVirtualized: boolean };

function EditableCellsDemo({ frozenAndVirtualized }: DemoProps) {
  const initialRows = useMemo(() => frozenAndVirtualized
    ? Array.from({ length: 1000 }, (_, index) => ({
      ...employees[index % employees.length],
      id: `E${String(index + 1).padStart(4, '0')}`,
    }))
    : employees, [frozenAndVirtualized]);
  const [rows, setRows] = useState(initialRows);
  const [status, setStatus] = useState('No changes saved yet.');
  const updateEmployee = useCallback((id: string, patch: Partial<Employee>) => {
    setRows((current) => current.map((employee) => employee.id === id ? { ...employee, ...patch } : employee));
    const [field, value] = Object.entries(patch)[0];
    setStatus(`Saved ${id}: ${field} = ${String(value)}`);
  }, []);

  const columns = useMemo(() => helper.columns([
    helper.accessor('id', { header: 'ID (read only)', size: 120 }),
    helper.accessor('name', {
      header: 'Name · text',
      size: 200,
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit name for ${info.row.original.id}`}
          onConfirm={(name) => updateEmployee(info.row.original.id, { name })}
          renderEditor={({ value, onChange }) => (
            <InputGroup size="small" aria-label="Name" value={value} onChange={(event) => onChange(event.target.value)} />
          )}
        />
      ),
    }),
    helper.accessor('role', {
      header: 'Role · select',
      size: 160,
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit role for ${info.row.original.id}`}
          onConfirm={(role) => updateEmployee(info.row.original.id, { role })}
          renderEditor={({ value, onChange }) => (
            <HTMLSelect aria-label="Role" value={value} options={roles} onChange={(event) => onChange(event.target.value)} />
          )}
        />
      ),
    }),
    helper.accessor('hours', {
      header: 'Hours · number',
      size: 140,
      meta: { textAlign: 'end', tabularNums: true },
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit hours for ${info.row.original.id}`}
          onConfirm={(hours) => updateEmployee(info.row.original.id, { hours })}
          renderEditor={({ value, onChange }) => (
            <InputGroup size="small" type="number" aria-label="Hours" value={String(value)} onChange={(event) => onChange(Number(event.target.value))} />
          )}
        >
          {info.getValue()} hrs
        </BP_EditableCell>
      ),
    }),
    helper.accessor('startDate', {
      header: 'Start date · date',
      size: 175,
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit start date for ${info.row.original.id}`}
          onConfirm={(startDate) => updateEmployee(info.row.original.id, { startDate })}
          renderEditor={({ value, onChange }) => (
            <InputGroup size="small" type="date" aria-label="Start date" value={value} onChange={(event) => onChange(event.target.value)} />
          )}
        />
      ),
    }),
    helper.accessor('active', {
      header: 'Active · checkbox',
      size: 150,
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit active for ${info.row.original.id}`}
          onConfirm={(active) => updateEmployee(info.row.original.id, { active })}
          renderEditor={({ value, onChange }) => (
            <Checkbox label="Active" checked={value} onChange={(event) => onChange(event.currentTarget.checked)} />
          )}
        >
          {info.getValue() ? 'Yes' : 'No'}
        </BP_EditableCell>
      ),
    }),
    helper.accessor('notes', {
      header: 'Notes · custom editor',
      size: 280,
      cell: (info) => (
        <BP_EditableCell
          value={info.getValue()}
          aria-label={`Edit notes for ${info.row.original.id}`}
          confirmOnBlur={false}
          onConfirm={(notes) => updateEmployee(info.row.original.id, { notes })}
          renderEditor={({ value, onChange, confirm, cancel }) => (
            <div className="bp-table-demo-notes-editor">
              <TextArea rows={1} aria-label="Notes" value={value} onChange={(event) => onChange(event.target.value)} />
              <Button size="small" icon="tick" aria-label="Save notes" onClick={confirm} />
              <Button size="small" icon="cross" aria-label="Cancel notes" onClick={cancel} />
            </div>
          )}
        >
          {info.getValue() || <span className="bp6-text-muted">Add a note…</span>}
        </BP_EditableCell>
      ),
    }),
  ]), [updateEmployee]);

  return (
    <>
      <p className="bp-table-demo-hint">
        Double-click a value, or Tab to it and press Enter or Space, to edit. Enter or leaving the
        editor saves; Escape cancels. Notes use explicit Save and Cancel buttons and support
        multiple lines. ID is read only. Try sorting after editing a value.
      </p>
      <div className="bp-table-demo-wrapper bp-table-demo-editable-cells">
        <BP_Table
          data={rows}
          columns={columns}
          defaultColumn={defaultColumn}
          getRowId={(employee) => employee.id}
          rowHeight={36}
          enableFocusedCell
          autoResetCellSelection={false}
          enableCopyOnSelect
          enableSorting
          enableCellHover
          enableRowVirtualization={frozenAndVirtualized}
          numFrozenColumns={frozenAndVirtualized ? 2 : 0}
          numFrozenRows={frozenAndVirtualized ? 1 : 0}
        />
      </div>
      <p role="status">{status}</p>
      <Button onClick={() => { setRows(initialRows); setStatus('No changes saved yet.'); }}>Reset data</Button>
    </>
  );
}

const meta = {
  title: 'BP_Table/Double Click to Edit',
  component: EditableCellsDemo,
  args: { frozenAndVirtualized: false },
  parameters: {
    docs: {
      description: {
        component: 'Use BP_EditableCell in any column cell renderer. A single click selects the cell; double-click to edit. The renderEditor prop can return any input or custom control. The caller saves confirmed values to its own data.',
      },
    },
  },
} satisfies Meta<typeof EditableCellsDemo>;

export default meta;
export const InputTypes: StoryObj<typeof meta> = {};
export const FrozenAndVirtualized: StoryObj<typeof meta> = {
  args: { frozenAndVirtualized: true },
};
