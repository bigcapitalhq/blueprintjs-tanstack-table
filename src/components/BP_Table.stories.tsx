import type { Meta, StoryObj } from '@storybook/react';
import { useCallback, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  createColumnHelper,
  functionalUpdate,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';
import { Button, Checkbox, InputGroup, Intent, Menu, MenuItem, Tag } from '@blueprintjs/core';
import { BP_Table, type BP_TableProps } from './BP_Table';
import type { BP_MenuContext } from './common/menu-context.ts';
import {
  TableLoadingOption,
  type BP_RowSelectionState,
  type BP_ExpandedRowsState,
  type BP_TableFeatures,
  type BP_VisibilityState,
} from '../types.ts';
import './BP_Table.stories.css';

type Person = {
  id: number;
  name: string;
  age: number;
  role: string;
  children?: Person[];
};

const helper = createColumnHelper<BP_TableFeatures, Person>();

const columns = helper.columns([
  helper.accessor('id', { header: 'ID' }),
  helper.accessor('name', { header: 'Name' }),
  helper.accessor('age', { header: 'Age' }),
  helper.accessor('role', { header: 'Role' }),
]);

const data: Person[] = [
  { id: 1, name: 'Ada Lovelace', age: 36, role: 'Mathematician' },
  { id: 2, name: 'Alan Turing', age: 41, role: 'Computer Scientist' },
  { id: 3, name: 'Grace Hopper', age: 85, role: 'Admiral' },
];

const groupedColumns = helper.columns([
  helper.group({
    id: 'identity',
    header: 'Identity',
    columns: helper.columns([
      helper.accessor('id', { header: 'ID' }),
      helper.accessor('name', { header: 'Name' }),
    ]),
  }),
  helper.group({
    id: 'profile',
    header: 'Profile',
    columns: helper.columns([
      helper.accessor('age', { header: 'Age' }),
      helper.accessor('role', { header: 'Role' }),
    ]),
  }),
]);

const meta = {
  title: 'BP_Table/Basic',
  component: BP_Table as ComponentType<BP_TableProps<Person>>,
} satisfies Meta<ComponentType<BP_TableProps<Person>>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  args: {
    data,
    columns,
    enableColumnReordering: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
      </div>
    ),
  ],
};

export const HoverBackgrounds: Story = {
  args: {
    data,
    columns,
    numFrozenColumns: 1,
    enableRowHover: true,
    enableCellHover: true,
  },
  argTypes: {
    enableRowHover: { control: 'boolean' },
    enableCellHover: { control: 'boolean' },
  },
  parameters: {
    controls: { include: ['enableRowHover', 'enableCellHover'] },
  },
  decorators: Basic.decorators,
};

const biographies: Record<number, string> = {
  1: 'Ada Lovelace described how the Analytical Engine could calculate Bernoulli numbers.',
  2: 'Alan Turing used a simple abstract machine to explore which problems can be computed.',
  3: 'Grace Hopper developed an early compiler and helped shape COBOL.',
};

export const RowDetails: Story = {
  args: {
    data,
    columns,
    getRowId: (person) => String(person.id),
    renderRowDetail: (row) => <p>{biographies[row.original.id]}</p>,
    initialExpandedRows: { '1': true },
    rowDetailHeight: 72,
    rowExpanderIconProps: { size: 16 },
    rowExpanderButtonProps: (row) => ({
      title: `${row.getIsExpanded() ? 'Hide' : 'Read'} biography for ${row.original.name}`,
    }),
  },
  decorators: Basic.decorators,
};

export const ControlledRowDetails: Story = {
  args: RowDetails.args,
  decorators: Basic.decorators,
  render: function ControlledRowDetailsTable(args) {
    const [expandedRows, setExpandedRows] = useState<BP_ExpandedRowsState>({});
    return (
      <>
        <div className="bp-table-demo-toolbar">
          <Button onClick={() => setExpandedRows(true)}>Expand all</Button>
          <Button onClick={() => setExpandedRows({})}>Collapse all</Button>
        </div>
        <BP_Table {...args} expandedRows={expandedRows} onExpandedRowsChange={setExpandedRows} />
      </>
    );
  },
};

export const ExpandingSubRows: Story = {
  args: {
    data: [{ ...data[0], children: [data[1]] }, data[2]],
    columns,
    getRowId: (person) => String(person.id),
    getSubRows: (person) => person.children,
  },
  decorators: Basic.decorators,
};

export const ColumnGroups: Story = {
  args: {
    data,
    columns: groupedColumns,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          Nested columns render on a second header row. Each group header spans the width of its
          child columns; resizing still operates on the leaf columns.
        </p>
      </div>
    ),
  ],
};

export const Loading: Story = {
  args: {
    data,
    columns,
    enableColumnReordering: true,
    loadingOptions: [
      TableLoadingOption.CELLS,
      TableLoadingOption.COLUMN_HEADERS,
      TableLoadingOption.ROW_HEADERS,
    ],
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
      </div>
    ),
  ],
};

export const GhostCells: Story = {
  args: {
    data,
    columns,
    enableGhostCells: true,
  },
  render: () => {
    // Narrow columns guarantee the table is smaller than the viewport, so the
    // ghost cells fill a clearly visible amount of space.
    const ghostColumns = helper.columns([
      helper.accessor('id', { header: 'ID', size: 100 }),
      helper.accessor('name', { header: 'Name', size: 180 }),
      helper.accessor('age', { header: 'Age', size: 80 }),
    ]);

    return (
      <div className="bp-table-demo-wrapper">
        <BP_Table data={data} columns={ghostColumns} enableGhostCells={true} />
        <p className="bp-table-demo-hint">
          With <code>enableGhostCells</code>, leftover viewport space is filled with empty ghost
          cells in the body, column headers, and row headers instead of a blank background.
          Scrolling is disabled on the axes the ghosts fill. Resize the window, the columns, or
          the rows to watch the ghosts appear and disappear.
        </p>
      </div>
    );
  },
};

export const FocusSelection: Story = {
  args: {
    data,
    columns,
    enableColumnReordering: true,
    enableFocusedCell: true,
    enableCopyOnSelect: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          Click a cell to focus/select. Drag to select a range, Shift-click to extend, and
          Ctrl/Cmd-click or drag to add/subtract ranges. Click row/column headers or the corner
          menu to select rows/columns/all. Arrow keys move focus; Shift+arrows extend the
          selection. Tab moves focus, Cmd/Ctrl+A selects all, and Escape clears the selection.
          Press Cmd/Ctrl+C to copy the selected cells, then paste into a spreadsheet.
          A single selected cell shows only its border; two or more selected cells also show
          a background tint.
        </p>
      </div>
    ),
  ],
};

export const RowHeadersDisabled: Story = {
  args: {
    data,
    columns,
    enableRowHeader: false,
    showRowSelectionCheckboxes: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          With <code>enableRowHeader=false</code>, the row-number column and the corner menu are
          hidden, mirroring Blueprint. The row-selection checkboxes column is independent and still
          renders, along with its select-all header.
        </p>
      </div>
    ),
  ],
};

export const RowSelection: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    function RowSelectionTable() {
      // Uncontrolled: the table owns the selection, seeded by
      // `defaultRowSelection`. The listener mirrors the latest selection into
      // the hint without taking control of the table.
      const selectionRef = useRef<BP_RowSelectionState>({ '1': true });
      const [selectedIds, setSelectedIds] = useState<string[]>(['1']);

      const handleRowSelectionChange = (updater: Updater<BP_RowSelectionState>) => {
        const next = functionalUpdate(updater, selectionRef.current);
        selectionRef.current = next;
        setSelectedIds(Object.keys(next));
      };

      return (
        <div className="bp-table-demo-wrapper">
          <BP_Table
            data={data}
            columns={columns}
            enableSorting={true}
            showRowSelectionCheckboxes={true}
            defaultRowSelection={{ '1': true }}
            // Row ids follow the data (not the row position), so selection
            // survives sorting and pagination.
            getRowId={(person) => String(person.id)}
            onRowSelectionChange={handleRowSelectionChange}
          />
          <p className="bp-table-demo-hint">
            A checkbox column is rendered right after the row numbers, with a select-all checkbox
            (indeterminate on partial selection) in its header. Shift-click a checkbox to select the
            inclusive range of rows. Selection is uncontrolled here — the table owns it, seeded by{' '}
            <code>defaultRowSelection</code> — while <code>onRowSelectionChange</code> reports every
            change.
            {selectedIds.length === 0
              ? ' No rows selected yet.'
              : ` Selected row ids: ${selectedIds.join(', ')}.`}
          </p>
        </div>
      );
    }
    return <RowSelectionTable />;
  },
};

export const ControlledRowSelection: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    function ControlledRowSelectionTable() {
      const [rowSelection, setRowSelection] = useState<BP_RowSelectionState>({ '2': true });

      const selectAll = () => {
        setRowSelection(Object.fromEntries(data.map((person) => [String(person.id), true])));
      };
      const clear = () => setRowSelection({});

      return (
        <div className="bp-table-demo-wrapper">
          <div className="bp-table-demo-toolbar">
            <Button size="small" text="Select all" onClick={selectAll} />
            <Button size="small" text="Clear" onClick={clear} />
          </div>
          <BP_Table
            data={data}
            columns={columns}
            showRowSelectionCheckboxes={true}
            getRowId={(person) => String(person.id)}
            rowSelection={rowSelection}
            onRowSelectionChange={setRowSelection}
          />
          <p className="bp-table-demo-hint">
            Selection is fully controlled from outside the table: the toolbar and the checkboxes
            both update the <code>rowSelection</code> prop via <code>onRowSelectionChange</code>.
            Currently selected: {Object.keys(rowSelection).length} row(s).
          </p>
        </div>
      );
    }
    return <ControlledRowSelectionTable />;
  },
};

export const BodyContextMenu: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    const [people, setPeople] = useState(data);
    const [status, setStatus] = useState(
      'Right-click a cell to open the context menu.',
    );

    const renderBodyContextMenu = useCallback(
      (context: BP_MenuContext<Person>) => {
        const row = context.getTargetRow();
        const cellCount = context.getUniqueCells().length;
        return (
          <Menu>
            <MenuItem
              icon="clipboard"
              text={cellCount === 1 ? 'Copy cell' : `Copy ${cellCount} cells`}
              onClick={() => setStatus(`Copied ${cellCount} cell${cellCount === 1 ? '' : 's'}.`)}
            />
            {row != null && (
              <MenuItem
                icon="trash"
                intent={Intent.DANGER}
                text={`Remove ${row.original.name}`}
                onClick={() => {
                  setPeople((current) => current.filter((person) => person.id !== row.original.id));
                  setStatus(`Removed ${row.original.name}.`);
                }}
              />
            )}
          </Menu>
        );
      },
      [],
    );

    return (
      <div className="bp-table-demo-wrapper">
        <BP_Table
          data={people}
          columns={columns}
          enableFocusedCell={true}
          bodyContextMenuRenderer={renderBodyContextMenu}
        />
        <p className="bp-table-demo-hint">
          {status} Drag or Shift-click to select a range first: a right-click inside the selection
          acts on the whole selection; a right-click outside it moves the selection to the clicked
          cell. Right-clicking a ghost cell or empty space falls back to the browser menu.
        </p>
      </div>
    );
  },
};

export const Sorting: Story = {
  args: {
    data,
    columns,
    enableColumnReordering: true,
    enableSorting: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          Hover a column header and click the chevron to open the sort menu. Pick Sort Asc/Desc to
          reorder rows, or Clear Sort to remove the current sort.
        </p>
      </div>
    ),
  ],
};

export const ControlledSorting: Story = {
  args: {
    data,
    columns,
    enableColumnReordering: true,
    enableSorting: true,
  },
  render: () => {
    function ControlledSortingTable() {
      const [sorting, setSorting] = useState<SortingState>([]);
      return (
        <div className="bp-table-demo-wrapper">
          <BP_Table
            data={data}
            columns={columns}
            enableColumnReordering={true}
            enableSorting={true}
            state={{ sorting }}
            onSortingChange={setSorting}
          />
          <p className="bp-table-demo-hint">
            Sorting state is owned by the caller: currently{' '}
            {sorting.length === 0
              ? 'unsorted'
              : sorting.map((s) => `${s.id} (${s.desc ? 'desc' : 'asc'})`).join(', ')}.
          </p>
        </div>
      );
    }
    return <ControlledSortingTable />;
  },
};

const virtualizedData: Person[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: index + 1,
  name: `Person ${index + 1}`,
  age: 20 + (index % 60),
  role: ['Engineer', 'Designer', 'Manager', 'Analyst'][index % 4],
}));

export const RowReordering: Story = {
  args: {
    data: virtualizedData.slice(0, 50),
    columns,
    enableRowReordering: true,
    enableRowResizing: true,
    enableRowVirtualization: true,
    showRowSelectionCheckboxes: true,
    numFrozenColumns: 1,
    numFrozenRows: 1,
    rowHeight: 28,
  },
  render: function RowReorderingStory(args) {
    const [people, setPeople] = useState(args.data);

    return (
      <div className="bp-table-demo-wrapper">
        <BP_Table {...args} data={people} getRowId={(person) => String(person.id)} onRowOrderChange={setPeople} />
        <p className="bp-table-demo-hint">
          Drag a row by its grip and drop it onto another row. You can also focus a grip and use the Up and Down arrow keys.
        </p>
      </div>
    );
  },
};

export const RowVirtualization: Story = {
  args: {
    data: virtualizedData,
    columns,
    enableColumnReordering: true,
    enableFocusedCell: true,
    enableRowVirtualization: true,
    overscanRowCount: 10,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          Renders only the visible rows (plus overscan) out of 10,000. Scrolling, focus, and
          selection still operate on the full data set.
        </p>
      </div>
    ),
  ],
};

export const ColumnVisibility: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    // Local column defs so the non-hideable ID column doesn't leak into the
    // other stories.
    const visibilityColumns = helper.columns([
      helper.accessor('id', { header: 'ID', enableHiding: false }),
      helper.accessor('name', { header: 'Name' }),
      helper.accessor('age', { header: 'Age' }),
      helper.accessor('role', { header: 'Role' }),
    ]);
    const hideableColumnIds = ['name', 'age', 'role'];

    function ColumnVisibilityTable() {
      const [columnVisibility, setColumnVisibility] = useState<BP_VisibilityState>({});

      const isVisible = (columnId: string) => columnVisibility[columnId] ?? true;
      const allVisible = hideableColumnIds.every(isVisible);

      const toggleColumn = (columnId: string) => {
        setColumnVisibility((prev) => ({ ...prev, [columnId]: !(prev[columnId] ?? true) }));
      };

      const toggleAll = () => {
        setColumnVisibility(
          allVisible
            ? Object.fromEntries(hideableColumnIds.map((id) => [id, false] as const))
            : {},
        );
      };

      return (
        <div className="bp-table-demo-wrapper">
          <div className="bp-table-demo-toolbar">
            <Checkbox label="Toggle all" checked={allVisible} onChange={toggleAll} />
            <Checkbox label="ID" checked={isVisible('id')} disabled />
            <Checkbox label="Name" checked={isVisible('name')} onChange={() => toggleColumn('name')} />
            <Checkbox label="Age" checked={isVisible('age')} onChange={() => toggleColumn('age')} />
            <Checkbox label="Role" checked={isVisible('role')} onChange={() => toggleColumn('role')} />
          </div>
          <BP_Table
            data={data}
            columns={visibilityColumns}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
          />
          <p className="bp-table-demo-hint">
            Column visibility is fully controlled from outside the table: the checkboxes update the{' '}
            <code>columnVisibility</code> prop via <code>onColumnVisibilityChange</code>. The ID
            column defines <code>enableHiding: false</code>, so its checkbox is disabled and never
            hidden.
          </p>
        </div>
      );
    }

    return <ColumnVisibilityTable />;
  },
};

export const RowResizing: Story = {
  args: {
    data,
    columns,
    enableRowResizing: true,
    defaultRowHeights: [40, undefined, 60],
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper">
        <Story />
        <p className="bp-table-demo-hint">
          Drag the horizontal handle at the bottom of a row header to resize that row. Heights are
          managed internally (uncontrolled) and clamped between 6 and 100px; rows without an
          override keep the default height.
        </p>
      </div>
    ),
  ],
};

export const ControlledRowResizing: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    function ControlledRowResizingTable() {
      const [rowHeights, setRowHeights] = useState<Array<number | undefined>>([]);

      const handleRowHeightChanged = (index: number, height: number) => {
        setRowHeights((prev) => {
          const next = prev.slice();
          next[index] = height;
          return next;
        });
      };

      const summary = rowHeights
        .map((height, index) => (height != null ? `row ${index + 1}: ${height}px` : null))
        .filter((entry): entry is string => entry != null)
        .join(', ');

      return (
        <div className="bp-table-demo-wrapper">
          <BP_Table
            data={data}
            columns={columns}
            enableRowResizing={true}
            rowHeights={rowHeights}
            onRowHeightChanged={handleRowHeightChanged}
          />
          <p className="bp-table-demo-hint">
            Row heights are fully controlled from outside the table: the{' '}
            <code>onRowHeightChanged</code> listener updates the <code>rowHeights</code> prop on
            every change during the drag.
            {summary.length > 0 && <span> Current heights — {summary}.</span>}
          </p>
        </div>
      );
    }

    return <ControlledRowResizingTable />;
  },
};

type Employee = {
  id: number;
  name: string;
  active: boolean;
  role: 'Engineer' | 'Designer' | 'Manager' | 'Analyst';
};

const employeeHelper = createColumnHelper<BP_TableFeatures, Employee>();

const employeeData: Employee[] = [
  { id: 1, name: 'Ada Lovelace', active: true, role: 'Engineer' },
  { id: 2, name: 'Alan Turing', active: false, role: 'Engineer' },
  { id: 3, name: 'Grace Hopper', active: true, role: 'Manager' },
  { id: 4, name: 'Margaret Hamilton', active: false, role: 'Designer' },
  { id: 5, name: 'Katherine Johnson', active: true, role: 'Analyst' },
];

const roleIntent: Record<Employee['role'], Intent> = {
  Engineer: Intent.PRIMARY,
  Designer: Intent.SUCCESS,
  Manager: Intent.WARNING,
  Analyst: Intent.NONE,
};

export const EditableCells: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    function EditableCellsTable() {
      const [employees, setEmployees] = useState<Employee[]>(employeeData);

      const updateEmployee = useCallback((id: number, patch: Partial<Employee>) => {
        setEmployees((prev) =>
          prev.map((employee) => (employee.id === id ? { ...employee, ...patch } : employee)),
        );
      }, []);

      // Local column defs so the cell editors can close over the story state.
      const editableColumns = useMemo(
        () =>
          employeeHelper.columns([
            employeeHelper.accessor('id', {
              header: 'ID',
              size: 60,
              meta: { textAlign: 'end', verticalAlign: 'middle' },
            }),
            employeeHelper.accessor('name', {
              header: 'Name',
              size: 220,
              meta: { bodyCellClassName: 'bp-table-demo-cell bp-table-demo-cell-input' },
              cell: (info) => (
                <div
                  className="bp-table-demo-cell-content"
                  onKeyDown={(event) => event.stopPropagation()}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <InputGroup
                    size="small"
                    fill
                    value={info.getValue()}
                    onChange={(event) =>
                      updateEmployee(info.row.original.id, { name: event.target.value })
                    }
                  />
                </div>
              ),
            }),
            employeeHelper.accessor('active', {
              header: 'Active',
              size: 80,
              meta: {
                bodyCellClassName: 'bp-table-demo-cell',
                textAlign: 'center',
              },
              cell: (info) => (
                <div
                  className="bp-table-demo-cell-content"
                  onKeyDown={(event) => event.stopPropagation()}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <Checkbox
                    checked={info.getValue()}
                    onChange={(event) =>
                      updateEmployee(info.row.original.id, { active: event.target.checked })
                    }
                  />
                </div>
              ),
            }),
            employeeHelper.accessor('role', {
              header: 'Role',
              size: 140,
              meta: { bodyCellClassName: 'bp-table-demo-cell' },
              cell: (info) => <Tag intent={roleIntent[info.getValue()]}>{info.getValue()}</Tag>,
            }),
          ]),
        [updateEmployee],
      );

      return (
        <div className="bp-table-demo-wrapper">
          <BP_Table data={employees} columns={editableColumns} rowHeight={30} />
          <p className="bp-table-demo-hint">
            Cell renderers are ordinary React components: a Blueprint <code>InputGroup</code>{' '}
            for Name, a <code>Checkbox</code> for Active, and a <code>Tag</code> whose intent
            follows the Role value. Rows live in the story state and every edit flows back
            through <code>setEmployees</code>. The ID column uses <code>meta.textAlign</code> and{' '}
            <code>meta.verticalAlign</code> for its header and values. Editors
            stop key/pointer propagation so the table selection and keyboard handling do not
            interfere with typing.
          </p>
        </div>
      );
    }

    return <EditableCellsTable />;
  },
};

type WidePerson = {
  id: number;
  name: string;
  team: string;
  role: string;
  location: string;
  age: number;
  salary: number;
};

type WideStory = StoryObj<BP_TableProps<WidePerson>>;

const wideHelper = createColumnHelper<BP_TableFeatures, WidePerson>();

const wideColumns = wideHelper.columns([
  wideHelper.accessor('id', { header: 'ID', size: 60 }),
  wideHelper.accessor('name', { header: 'Name', size: 180 }),
  wideHelper.accessor('team', { header: 'Team', size: 140 }),
  wideHelper.accessor('role', { header: 'Role', size: 150 }),
  wideHelper.accessor('location', { header: 'Location', size: 170 }),
  wideHelper.accessor('age', { header: 'Age', size: 80 }),
  wideHelper.accessor('salary', { header: 'Salary', size: 130 }),
]);

const teams = ['Platform', 'Design', 'Data', 'Growth'];
const locations = ['London', 'Berlin', 'Austin', 'Tokyo'];
const wideRoles = ['Engineer', 'Designer', 'Manager', 'Analyst'];

const wideData: WidePerson[] = Array.from({ length: 120 }, (_, index) => ({
  id: index + 1,
  name: `Person ${index + 1}`,
  team: teams[index % teams.length],
  role: wideRoles[index % wideRoles.length],
  location: locations[index % locations.length],
  age: 20 + (index % 60),
  salary: 60000 + (index % 40) * 1500,
}));

export const FrozenColumnsAndRows: Story = {
  args: {
    data,
    columns,
  },
  render: () => (
    <div className="bp-table-demo-wrapper">
      <BP_Table
        data={wideData}
        columns={wideColumns}
        numFrozenColumns={2}
        numFrozenRows={2}
        enableColumnReordering={true}
        enableSorting={true}
        enableRowResizing={true}
        enableFocusedCell={true}
      />
      <p className="bp-table-demo-hint">
        The first two columns and the first two rows are frozen, and the column/row headers are
        always frozen. Scroll both axes: the frozen areas stay in place while the body scrolls
        underneath them. Click cells (including frozen ones), drag selections across the frozen
        boundary, resize columns and rows, and reorder columns — dropping a column inside the
        frozen area freezes it.
      </p>
    </div>
  ),
};

export const FrozenRightColumns: WideStory = {
  args: {
    data: wideData,
    columns: wideColumns,
    numFrozenColumns: 1,
    numFrozenRightColumns: 2,
    numFrozenRows: 1,
    enableColumnReordering: true,
    enableSorting: true,
    enableFocusedCell: true,
    enableRowVirtualization: true,
  },
  argTypes: {
    numFrozenColumns: { control: { type: 'number', min: 0, step: 1 } },
    numFrozenRightColumns: { control: { type: 'number', min: 0, step: 1 } },
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper" style={{ maxWidth: 680 }}>
        <Story />
        <p className="bp-table-demo-hint">
          Scroll across the table or drag a column to either edge. Set the left count to zero
          to freeze only the rightmost columns.
        </p>
      </div>
    ),
  ],
};

export const FrozenRightColumnsFullWidth: WideStory = {
  parameters: { layout: 'fullscreen' },
  args: {
    ...FrozenRightColumns.args,
    data: wideData.slice(0, 8),
    enableGhostCells: true,
    numFrozenColumns: 2,
    numFrozenRightColumns: 2,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-wrapper" style={{ width: '100%' }}>
        <Story />
        <p className="bp-table-demo-hint">
          Ghost cells fill the space below the rows and between Location and the frozen Age
          and Salary columns. Narrow the canvas to scroll Team, Role, and Location.
        </p>
      </div>
    ),
  ],
};

const virtualizedWideData: WidePerson[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: index + 1,
  name: `Person ${index + 1}`,
  team: teams[index % teams.length],
  role: wideRoles[index % wideRoles.length],
  location: locations[index % locations.length],
  age: 20 + (index % 60),
  salary: 60000 + (index % 40) * 1500,
}));

export const FrozenColumnsVirtualized: Story = {
  args: {
    data,
    columns,
  },
  render: () => (
    <div className="bp-table-demo-wrapper">
      <BP_Table
        data={virtualizedWideData}
        columns={wideColumns}
        numFrozenColumns={2}
        numFrozenRows={1}
        enableRowVirtualization={true}
        enableFocusedCell={true}
        overscanRowCount={10}
      />
      <p className="bp-table-demo-hint">
        The first two columns and the first row are frozen while 10,000 rows are virtualized: only
        the visible scrollable rows (plus overscan) are rendered in both the main and the frozen
        column quadrants. Arrow keys keep the focused cell scrolled into view without hiding it
        under the frozen areas.
      </p>
    </div>
  ),
};

export const RowSelectionFrozenVirtualized: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    function RowSelectionFrozenVirtualizedTable() {
      const [rowSelection, setRowSelection] = useState<BP_RowSelectionState>({});
      const selectedCount = Object.keys(rowSelection).length;

      return (
        <div className="bp-table-demo-wrapper">
          <BP_Table
            data={virtualizedWideData}
            columns={wideColumns}
            numFrozenColumns={2}
            enableRowVirtualization={true}
            enableFocusedCell={true}
            showRowSelectionCheckboxes={true}
            getRowId={(person) => String(person.id)}
            state={{ rowSelection }}
            onRowSelectionChange={setRowSelection}
          />
          <p className="bp-table-demo-hint">
            The checkbox column stays frozen next to the row numbers while the frozen columns and
            the 10,000 virtualized rows scroll around it. Selected rows: {selectedCount}.
          </p>
        </div>
      );
    }
    return <RowSelectionFrozenVirtualizedTable />;
  },
};

export const FrozenColumnsWithGhostCells: Story = {
  args: {
    data,
    columns,
  },
  render: () => {
    // Narrow columns guarantee the table is smaller than the viewport, so the
    // ghost cells fill the leftover space next to the frozen areas.
    const ghostColumns = wideHelper.columns([
      wideHelper.accessor('id', { header: 'ID', size: 60 }),
      wideHelper.accessor('name', { header: 'Name', size: 140 }),
      wideHelper.accessor('age', { header: 'Age', size: 70 }),
    ]);

    return (
      <div className="bp-table-demo-wrapper">
        <BP_Table
          data={wideData.slice(0, 6)}
          columns={ghostColumns}
          numFrozenColumns={1}
          numFrozenRows={1}
          enableGhostCells={true}
          enableFocusedCell={true}
        />
        <p className="bp-table-demo-hint">
          Ghost cells fill the leftover viewport space around the frozen row and column: empty
          columns after the data (in the header and the frozen row), empty rows below the data (in
          the frozen column), and the corner block shared by both.
        </p>
      </div>
    );
  },
};

export const AutoHeight: WideStory = {
  args: {
    data: wideData.slice(0, 60),
    columns: wideColumns,
    autoHeight: true,
    numFrozenColumns: 1,
    numFrozenRows: 1,
    enableFocusedCell: true,
    enableRowHover: true,
    enableColumnReordering: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-auto-height">
        <p className="bp-table-demo-hint">
          The table has no fixed viewport height: every row is rendered, the page scrolls, and the
          column headers plus the frozen row stay pinned to the top while the table is in view.
          Horizontal scrolling still happens inside the table so the frozen column stays put.
        </p>
        <Story />
        <p className="bp-table-demo-hint">
          End of the auto-height table. Keep scrolling the page to compare how the sticky headers
          release once the table leaves the viewport.
        </p>
      </div>
    ),
  ],
};

export const AutoHeightVirtualized: WideStory = {
  args: {
    data: virtualizedWideData,
    columns: wideColumns,
    autoHeight: true,
    enableRowVirtualization: true,
    overscanRowCount: 10,
    numFrozenColumns: 1,
    numFrozenRows: 1,
    enableFocusedCell: true,
    enableRowHover: true,
  },
  decorators: [
    (Story) => (
      <div className="bp-table-demo-auto-height">
        <p className="bp-table-demo-hint">
          10,000 rows with <code>autoHeight</code> and <code>enableRowVirtualization</code>: the
          table reserves the full height of every row for the page scrollbar, but only the rows near
          the viewport are rendered. The virtualizer follows the page scroll rather than an internal
          table scrollbar, and the headers plus the frozen row stay pinned to the top.
        </p>
        <Story />
        <p className="bp-table-demo-hint">
          End of the virtualized auto-height table. Check the row numbers on the left and the
          sticky header while scrolling; the DOM only contains a small window of rows.
        </p>
      </div>
    ),
  ],
};
