# blueprintjs-react-table

A Blueprint.js-styled data table for React, built on [TanStack Table v9](https://tanstack.com/table) with row virtualization from [TanStack Virtual](https://tanstack.com/virtual) and the look-and-feel of [Blueprint.js v6](https://blueprintjs.com/).

`BP_Table` recreates the classic Blueprint `<Table>` experience — a quadrant layout with frozen column and row headers, drag-to-reorder columns, sort menus, keyboard-driven focus and selection, and drag-to-resize rows — while keeping the full power of TanStack Table's headless API for data, columns, and state management. A Storybook is included to demo every feature.

## Features

### Layout & styling

- **Quadrant layout** — frozen column headers, row headers, and a scrollable body, rendered with Blueprint table styles.
- **Optional row headers** — hide the row-number column and the corner menu with `enableRowHeader={false}`, mirroring Blueprint's `enableRowHeader`; the row-selection checkboxes column and frozen columns are unaffected.
- **Frozen columns & rows** — freeze columns on the left (`numFrozenColumns`), right (`numFrozenRightColumns`), or both sides. Freeze the top rows with `numFrozenRows`.
- **Blueprint.js v6 skin** — cells, headers, selection overlays, and resize/reorder guides all use Blueprint colors and classes, so the table fits naturally into existing Blueprint apps.
- **Grouped column headers** — nested column definitions render on additional header rows; each group spans its child columns.
- **Ghost cells** — when the content is smaller than the viewport, leftover space is filled with empty cells (body, column headers, and row headers) instead of a blank background, and scrolling is disabled on the filled axes (`enableGhostCells`). Use `.bp6-table-cell-ghost-row` to style every cell in a filler row below the data, including its row header and selection cell.

### Interactivity

- **Column reordering** — drag column headers to reorder columns (`enableColumnReordering`).
- **Row reordering** — drag a row-header grip or use the arrow keys on a focused grip (`enableRowReordering` and `onRowOrderChange`).
- **Column resizing** — drag the resize handle on header cells (TanStack's `column.getResizeHandler()`).
- **Sorting** — hover a column header and use the chevron menu for *Sort Asc* / *Sort Desc* / *Clear Sort* (`enableSorting`); controlled or uncontrolled via `state.sorting` / `onSortingChange`.
- **Focused cell & keyboard navigation** — click a cell to focus it; arrow keys move focus, Shift+arrows extend the selection, Tab moves focus, Cmd/Ctrl+A selects everything, and Escape clears the selection (`enableFocusedCell`).
- **Editable cells** — use `BP_EditableCell` in a column renderer to display a formatted value until double-clicked or activated with the keyboard. Supply any input through `renderEditor`; Enter or blur saves the draft, and Escape cancels.
- **Region selection** — select cells by dragging, or full rows / columns / the whole table from the headers and corner menu; controlled or uncontrolled (`selectedRegions` / `onSelection`, `selectionModes`). Cell ranges are backed by TanStack Table's `cellSelectionFeature`, so drags, Shift-click extend, and Ctrl/Cmd-click multi-range include/exclude come from the plugin, and the selection survives sorting and reordering (it is keyed by row and column ids).
- **Row selection (checkboxes)** — opt-in checkboxes in a column right after the row numbers, with a select-all checkbox in the column's header (`showRowSelectionCheckboxes`, `rowSelectionColumnWidth`). Controlled or uncontrolled (`rowSelection` / `defaultRowSelection` + `onRowSelectionChange`, `getRowId`); shift-click selects a range, and checked rows are highlighted. This is independent of the region selection above.
- **Body context menu** — right-click a cell to open a custom Blueprint `Menu` (`bodyContextMenuRenderer`). A right-click outside the current selection selects the clicked cell first, and the renderer receives the selection (or the clicked cell) as a `BP_MenuContext` that also exposes the TanStack row and cell under the cursor.
- **Row resizing** — drag the horizontal handle at the bottom of a row header (`enableRowResizing`); controlled or uncontrolled, with configurable min/max heights.
- **Column visibility** — hide/show columns via the controlled `columnVisibility` prop or TanStack's standard state/`enableHiding` options.
- **Pagination (HOC)** — the `withPagination` higher-order component adds TanStack row pagination and a Blueprint-styled bar below any table component, keeping pagination out of the core table; client-side or manual/server-side (`manualPagination` + `pageCount` / `rowCount`).

### Performance & data

- **Row virtualization** — only the visible rows (plus an overscan buffer) are rendered, so the table scales to tens of thousands of rows (`enableRowVirtualization`, `overscanRowCount`). Virtualization follows the page scroll in `autoHeight` mode.
- **Full TanStack Table v9 option pass-through** — `columns`, `data`, `state`, `on*Change` callbacks, and every other table option are forwarded to `useReactTable`.
- **Loading skeletons** — render skeleton placeholders in the cells, column headers, and/or row headers (`loadingOptions`).
- **Column `meta` classnames** — style individual columns' outer body and header cells via `meta.bodyCellClassName` / `meta.headCellClassName`, or their inner content wrappers via `meta.bodyCellInnerClassName` / `meta.headCellInnerClassName`.
- **Column text alignment** — set `meta: { textAlign: 'end', verticalAlign: 'middle' }` on a column to align its header and body text together. Both options are independent. `textAlign` accepts `start`, `end`, `left`, `center`, or `right`. `verticalAlign` accepts `top`, `middle`, or `bottom`.
- **Tabular numbers** — set `meta: { tabularNums: true }` on a column to render its header and body text with `font-variant-numeric: tabular-nums`, so digits line up from row to row in numeric and currency columns.

## Requirements

- Node.js 18+
- React 18

## Getting started

```bash
npm install blueprintjs-react-table
```

The table renders with Blueprint's visual language, so your app must already
be styled with Blueprint and have React 18 installed:

```bash
npm install @blueprintjs/core @blueprintjs/icons @blueprintjs/select react react-dom @tanstack/react-table @tanstack/react-virtual
```

Import the compiled table styles once, alongside Blueprint's own styles (if
you don't already import them):

```tsx
import '@blueprintjs/core/lib/css/blueprint.css';
import '@blueprintjs/icons/lib/css/blueprint-icons.css';
import '@blueprintjs/select/lib/css/blueprint-select.css';
import 'blueprintjs-react-table/styles.css';

import { BP_Table } from 'blueprintjs-react-table';
```

```bash
# For developing this library:
npm install

# Run the Storybook with live demos of every feature
npm run storybook

# Run the bare Vite dev app
npm run dev
```

Storybook is the primary way to explore the component: it contains stories for the basic table, column groups, loading states, ghost cells, focus & selection, checkbox row selection, sorting (controlled and uncontrolled), virtualization with 10,000 rows, auto height (with and without virtualization), column visibility, row resizing (controlled and uncontrolled), and editable cells.

## Basic usage

`BP_Table` is a thin wrapper around TanStack Table: you define columns with `createColumnHelper` and pass `data` + `columns` in, exactly like any TanStack table.

```tsx
import { BP_Table } from 'blueprintjs-react-table';
import { createColumnHelper } from '@tanstack/react-table';
import type { BP_TableFeatures } from 'blueprintjs-react-table';

type Person = {
  id: number;
  name: string;
  age: number;
  role: string;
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

export function PeopleTable() {
  return <BP_Table data={data} columns={columns} />;
}
```

Enable Blueprint-style interactions with a few flags:

```tsx
<BP_Table
  data={data}
  columns={columns}
  enableColumnReordering
  enableSorting
  enableFocusedCell
  enableRowResizing
/>
```

Keep the first two columns, the last column, and the first row visible while scrolling.

```tsx
<BP_Table
  data={data}
  columns={columns}
  numFrozenColumns={2}
  numFrozenRightColumns={1}
  numFrozenRows={1}
  enableRowVirtualization
/>
```

Use `numFrozenRightColumns` on its own to freeze just the right edge. Both counts follow the
current order of visible data columns, so hiding or reordering a column updates the frozen set.
Row numbers and checkboxes are excluded from the counts. If the counts overlap, the left side
takes priority and each column appears once. Frozen rows follow the current sort order.

To pin specific columns by ID, omit the count for that side and use TanStack's
`columnPinning.start` (left), `columnPinning.end` (right), or `column.pin()`.

State can be controlled from outside the table through the standard TanStack props:

```tsx
const [sorting, setSorting] = useState<SortingState>([]);

<BP_Table
  data={data}
  columns={columns}
  enableSorting
  state={{ sorting }}
  onSortingChange={setSorting}
/>;
```

Row selection is opt-in and follows the usual controlled/uncontrolled pattern.
Pass `getRowId` so selection follows the data when the table is sorted or
paginated:

```tsx
// Uncontrolled: the table owns the selection, seeded by `defaultRowSelection`;
// `onRowSelectionChange` still reports every change.
<BP_Table
  data={data}
  columns={columns}
  showRowSelectionCheckboxes
  defaultRowSelection={{ '2': true }}
  getRowId={(person) => String(person.id)}
  onRowSelectionChange={(selection) => console.log(selection)}
/>;

// Controlled: the caller owns the selection through `rowSelection`.
const [rowSelection, setRowSelection] = useState<BP_RowSelectionState>({});

<BP_Table
  data={data}
  columns={columns}
  showRowSelectionCheckboxes
  getRowId={(person) => String(person.id)}
  rowSelection={rowSelection}
  onRowSelectionChange={setRowSelection}
/>;
```

`rowSelection` is a convenience alias for `state.rowSelection` (and wins when
both are provided), and `defaultRowSelection` seeds the uncontrolled mode,
falling back to `initialState.rowSelection`. `onRowSelectionChange` fires in
both modes, so an uncontrolled table can still report its selection.

`showRowSelectionCheckboxes` renders a checkbox column right after the
row-number column, with a select-all checkbox (and an indeterminate state) in
its header. Shift clicking a checkbox selects the inclusive range of rows. The
column is frozen alongside the row numbers; `rowSelectionColumnWidth` adjusts
its width (default `30`). Selection is separate from the region selection
(`selectedRegions`): checked rows are highlighted and can be read back with
TanStack's `table.getSelectedRowModel()`. Selecting a subset of rows with a
predicate is a regular table option: `enableRowSelection: (row) => …` disables
the checkbox of non-selectable rows.

### Row reordering

Enable `enableRowReordering` and pass a callback that saves the new order. The callback receives a new array, and the table displays the order you pass back as `data`.

```tsx
const [rows, setRows] = useState(data);

<BP_Table
  columns={columns}
  data={rows}
  getRowId={(row) => String(row.id)}
  enableRowReordering
  onRowOrderChange={setRows}
/>;
```

Drag a handle onto another row, or focus a handle and press Up or Down. Handles are available for top-level data rows when row headers are visible and sorting is clear. A stable `getRowId` keeps row selection attached to the same records as they move. When using `withPagination`, set `autoResetPageIndex={false}` to stay on the current page after saving the new order.

### Cell clicks and attributes

Use `getCellProps` to set HTML attributes on the data cell. This example opens
account details from any cell, styles every cell of an inactive account, and
places the account’s test ID on its account-number cell.

```tsx
<BP_Table
  data={accounts}
  columns={columns}
  getCellProps={({ row, column }) => ({
    className: row.original.active ? undefined : 'account-inactive',
    'data-testid': column.id === 'id' ? `account-row-${row.original.id}` : undefined,
    onClick: () => openAccountDetails(row.original),
  })}
/>
```

Cell classes are merged with the column’s `meta.bodyCellClassName`. The table
controls each cell’s position and dimensions.

Each body cell and column header has two styling targets: the outer cell
element and the inner wrapper around the rendered content. Use
`bodyCellInnerClassName` / `headCellInnerClassName` to style the content itself
without affecting padding, borders, or other cell-level styling.

```tsx
meta: {
  bodyCellClassName: 'amount-cell', // outer cell: padding and borders
  bodyCellInnerClassName: 'amount-value', // inner wrapper: the rendered value
  headCellClassName: 'amount-header-cell',
  headCellInnerClassName: 'amount-header-value',
}
```

### Editable cells

Wrap a column's display value in `BP_EditableCell`. Editors mount only while
editing, and the caller saves confirmed values back to its data:

```tsx
import { BP_EditableCell } from '@bigcapitalhq/blueprintjs-react-table';
import { InputGroup } from '@blueprintjs/core';

helper.accessor('name', {
  header: 'Name',
  cell: (info) => (
    <BP_EditableCell
      value={info.getValue()}
      aria-label={`Edit name for ${info.row.original.id}`}
      onConfirm={(name) => setRows((current) => current.map((row) =>
        row.id === info.row.original.id ? { ...row, name } : row
      ))}
      renderEditor={({ value, onChange }) => (
        <InputGroup
          aria-label="Name"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    />
  ),
});
```

Single-click to select a cell; double-click the value, or Tab to it and press
Enter or Space, to start editing. The
first input receives focus automatically. Enter saves; Escape discards the
draft. Tab or clicking elsewhere saves when focus leaves the editor. Moving
between controls inside one editor keeps it open. Unchanged values do not
call `onConfirm`.

With `enableFocusedCell`, saving or canceling returns focus to the table so
arrow-key navigation and selection shortcuts continue to work.
Set `autoResetCellSelection={false}` on the table to preserve the selection
when confirmed edits update its data.

`renderEditor` receives `{ value, onChange, confirm, cancel }` and can return
a select, number/date input, checkbox, textarea, or custom component. Textareas
keep Enter for newlines. Custom controls can call `event.preventDefault()`
to handle Enter or Escape themselves. For portaled controls or editors with
explicit Save/Cancel buttons, set `confirmOnBlur={false}` and call `confirm()`
or `cancel()` when finished. Call `onChange(nextValue)` before `confirm()` to
save a new value immediately.

Pass formatted content as children (for example, `{amount.toFixed(2)}`) and
use `disabled` to keep a cell read only. Use stable row IDs when saving edits
so updates follow records through sorting or pagination. Virtualization
unmounts offscreen editors and discards their unconfirmed drafts.

See **BP_Table / Double Click to Edit / Input Types** and **Frozen And Virtualized**
in Storybook for working examples.

### Expandable rows

Pass `renderRowDetail` to show additional content beneath a row. The disclosure
button appears in the first visible data column and supports Enter and Space.
`rowDetailHeight` sets the panel height in pixels (default 100). Longer content
scrolls inside the panel. With frozen columns, the panel spans the scrollable
columns. When all columns are frozen, the panel uses the first nonempty frozen side. The example below
uses a person record with an optional `bio` field.

```tsx
<BP_Table
  data={data}
  columns={columns}
  getRowId={(person) => String(person.id)}
  getRowCanExpand={(row) => Boolean(row.original.bio)}
  renderRowDetail={(row) => <p>{row.original.bio}</p>}
  initialExpandedRows={{ '1': true }}
  rowDetailHeight={80}
  rowExpanderIconProps={{ size: 16 }}
  rowExpanderButtonProps={(row) => ({
    title: `${row.getIsExpanded() ? 'Hide' : 'Read'} biography for ${row.original.name}`,
  })}
/>
```

The button shows `caret-right` when collapsed and `caret-down` when expanded.
`rowExpanderIconProps` accepts Blueprint `Icon` props, including `icon`,
`size`, and `color`. `rowExpanderButtonProps` accepts native button props.
Both accept a props object or a function of the TanStack row. A custom
`onClick` runs before the row toggles. Call `event.preventDefault()` to
cancel the toggle.

For a tree with the same columns at every level, supply
`getSubRows={(record) => record.children}`. Parents get a disclosure button,
and expanded children appear in the row model. Use stable row IDs for both
trees and detail panels.

Expansion is uncontrolled by default. Pass `initialExpandedRows` to choose
which rows start open. Pass `expandedRows` to control expansion from a parent.

```tsx
const [expandedRows, setExpandedRows] = useState<BP_ExpandedRowsState>({});

<BP_Table
  data={data}
  columns={columns}
  getRowId={(person) => String(person.id)}
  renderRowDetail={(row) => <p>{row.original.bio}</p>}
  expandedRows={expandedRows}
  onExpandedRowsChange={setExpandedRows}
/>;
```

`onExpandedRowsChange` receives the next expansion value in either mode.
Use a row-ID map to expand specific rows, `{}` to collapse all rows, or
`true` to expand every eligible row. The standard TanStack `state.expanded`,
`initialState.expanded`, and `onExpandedChange` options are also supported.
The dedicated value and initial-value props take precedence over their
corresponding state options.

Right-click context menus are customized with a renderer that receives the
Blueprint-style `BP_MenuContext` (the equivalent of Blueprint's `MenuContext`)
and returns the menu to show:

```tsx
import { Menu, MenuItem } from '@blueprintjs/core';

<BP_Table
  data={data}
  columns={columns}
  bodyContextMenuRenderer={(context) => (
    <Menu>
      <MenuItem icon="trash" text={`Delete ${context.getTargetRow()?.original.name ?? 'row'}`} />
      <MenuItem icon="clipboard" text={`Copy ${context.getUniqueCells().length} cells`} />
    </Menu>
  )}
/>;
```

`getTarget()` / `getTargetRow()` / `getTargetCell()` report the right-clicked
cell, and `getRegions()` / `getSelectedRegions()` report the user-intended
regions: the current selection when the right-click landed inside it, otherwise
just the clicked cell. A right-click outside the current selection moves the
selection (and the focused cell, when `enableFocusedCell` is enabled) to the
clicked cell before the menu opens. Right-clicks that don't land on a body cell
(ghost cells, empty space) fall back to the browser's native context menu.
Pass `enableBodyContextMenu={false}` to disable the custom menu.

## Pagination (HOC)

Pagination is layered on top of `BP_Table` by the `withPagination` higher-order
component, so the core table stays pagination-free. The HOC registers TanStack's
row pagination feature, owns the page state, and renders a Blueprint-styled bar
below the table:

```tsx
import { BP_Table, withPagination } from 'blueprintjs-react-table';

const PaginatedTable = withPagination(BP_Table);

<PaginatedTable data={data} columns={columns} initialPageSize={20} />;
```

Pagination options (on top of every `BP_TableProps`):

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `initialPageSize` | `number` | `10` | Initial page size for uncontrolled pagination. |
| `initialPageIndex` | `number` | `0` | Initial zero-based page index for uncontrolled pagination. |
| `pageSizeOptions` | `readonly number[]` | `[10, 20, 50, 100]` | Page sizes offered by the bar's select. |
| `showPaginationBar` | `boolean` | `true` | Hide the bar while keeping the table paginated. |
| `paginationWithEdges` | `boolean` | `true` | Show the first and last page buttons. Set to `false` for previous and next buttons only. |
| `paginationBarClassName` | `string` | — | Class name(s) for the pagination bar. |

Both `PaginatedTable` and `TablePaginationBar` accept Blueprint props for their controls:

```tsx
<PaginatedTable
  data={data}
  columns={columns}
  paginationButtonProps={(action) => ({
    size: 'small',
    intent: action === 'next' ? 'primary' : 'none',
  })}
  pageSizeSelectProps={{ popoverProps: { placement: 'top-start' } }}
  pageSizeButtonProps={{ size: 'small', variant: 'outlined' }}
/>
```

Pass a single `ButtonProps` object to style all visible navigation buttons, or
use the callback to customize `first`, `previous`, `next`, and `last` individually.
A button's `onClick` runs before navigation and can cancel it with `event.preventDefault()`.
Use `pageSizeOptions` to set the select's items.

Pagination becomes controlled when `state.pagination` is provided; pair it with
`onPaginationChange`:

```tsx
const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

<PaginatedTable
  data={data}
  columns={columns}
  state={{ pagination }}
  onPaginationChange={setPagination}
/>;
```

For server-side pagination, pass `manualPagination` plus `pageCount` (or
`rowCount`) and hand the table only the current page of rows; the table then
skips client-side slicing and the bar uses the supplied counts:

```tsx
<PaginatedTable
  data={currentPageRows}
  columns={columns}
  manualPagination
  pageCount={totalPageCount}
  rowCount={totalRowCount}
  state={{ pagination }}
  onPaginationChange={setPagination}
/>;
```

Notes:

- Pagination composes with sorting, row virtualization, frozen rows/columns,
  and row resizing. Sorting (or a `data` change) resets to the first page by
  default, per TanStack's `autoResetPageIndex`.
- Row numbers, ledger striping, and row resizing are **page-local**: each page
  numbers its rows starting at 1. Cell selections are keyed by row ids, so a
  range can light up on every page it overlaps (TanStack's `cellSelectionFeature`
  semantics); the `onSelection` callback reports regions resolved against the
  currently rendered page's rows.

### Pagination bar

The bar rendered below the table is the exported `TablePaginationBar` component.
`withPagination` renders it for you, and it can also be used standalone for a
custom pagination implementation. It is presentational: page state and
navigation are owned by the caller.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pageIndex` | `number` | — | Zero-based index of the current page. |
| `pageSize` | `number` | — | Number of rows shown per page. |
| `paginationWithEdges` | `boolean` | `true` | Show the first and last page buttons. |
| `pageCount` | `number` | — | Total number of pages. `undefined` means the count is unknown (typical for manual pagination without `rowCount`): "last" navigation is disabled and "next" stays enabled. |
| `rowCount` | `number` | — | Total number of rows across all pages, used for the "1–10 of 240" summary. When `undefined`, the summary is omitted. |
| `pageSizeOptions` | `readonly number[]` | `[10, 20, 50, 100]` | Page sizes offered by the rows-per-page select. |
| `onPageIndexChange` | `(pageIndex: number) => void` | — | Invoked with the requested page index when a navigation control is used. |
| `onPageSizeChange` | `(pageSize: number) => void` | — | Invoked with the requested page size when the rows-per-page select changes. |
| `className` | `string` | — | Class name(s) for the bar. |

## Core props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `data` / `columns` | TanStack `TableOptions` | — | Table data and column definitions (full TanStack option set is forwarded). |
| `defaultColumn` | TanStack `TableOptions['defaultColumn']` | — | Default options for each column. `meta` is merged one level deep, with each column's keys taking precedence. |
| `getCellProps` | `(cell) => props` | — | HTML attributes and event handlers for each rendered data cell. |
| `rowHeight` | `number` | `20` | Height of each body row, in pixels. |
| `rowHeaderWidth` | `number` | `30` (`50` with row reordering configured) | Width of the frozen row-header column, in pixels. |
| `enableRowHeader` | `boolean` | `true` | Render the row-number column; when `false`, the row headers and the corner menu are hidden (the checkbox column and frozen columns are unaffected). |
| `columnHeaderHeight` | `number` | `30` | Height of the frozen column-header row(s), in pixels. |
| `enableColumnReordering` | `boolean` | `false` | Drag column headers to reorder columns. |
| `enableRowReordering` | `boolean` | `false` | Show row drag handles when `onRowOrderChange` is provided and the rows are unsorted. |
| `onRowOrderChange` | `(data) => void` | — | Receives the reordered data array. Pass it back as `data` to apply the move. |
| `enableSorting` | `boolean` | `false` | Chevron sort menu on sortable headers; also enables TanStack sorting. |
| `enableFocusedCell` | `boolean` | `false` | Focused cell with keyboard navigation and selection (arrow keys, Shift+arrows, Tab, Cmd/Ctrl+A, Escape). |
| `enableCopyOnSelect` | `boolean` | `false` | Press Ctrl+C (Cmd+C on macOS) to copy the selected cells for pasting into Google Sheets or Excel. |
| `enableGhostCells` | `boolean` | `false` | Fill leftover viewport space with empty cells (body, column headers, row headers) when the content doesn't overflow; scrolling is disabled on filled axes. |
| `autoHeight` | `boolean` | `false` | Grow the container to the full height of its rows and let the page scroll vertically. Column headers and frozen rows stick to the top of the viewport. |
| `bodyContextMenuRenderer` | `(context: BP_MenuContext<TData>) => ReactElement \| null \| undefined` | — | Render a custom context menu when right-clicking a body cell. |
| `enableBodyContextMenu` | `boolean` | `true` when a renderer is set | Whether the body context menu is enabled. |
| `onFocusedCell` | `(cell: FocusedCellCoordinates) => void` | — | Fires when the focused cell changes. The focused cell is the active cell of TanStack's cell selection feature; it is not controllable directly. |
| `onFocusedRegion` | `(region) => void` | — | Fires when the focused region changes. |
| `selectedRegions` / `onSelection` | `Region[]` / callback | — | Controlled region selection (`selectedRegions`), backed by TanStack's `cellSelection` state; `onSelection` fires in both modes. Full-row/column/table regions are emulated as ranges spanning all visible rows/columns. |
| `selectionModes` | `RegionCardinality[]` | all | Restricts which selection types are allowed (cells, rows, columns, table). |
| `showRowSelectionCheckboxes` | `boolean` | `false` | Checkbox column right after the row numbers, with a select-all checkbox in its header; independent of the region selection. |
| `rowSelectionColumnWidth` | `number` | `30` | Width of the row-selection checkbox column (only used with `showRowSelectionCheckboxes`). |
| `rowSelection` | `BP_RowSelectionState` | — | Controlled row selection (`true` = selected). Convenience alias for `state.rowSelection`. |
| `defaultRowSelection` | `BP_RowSelectionState` | — | Initial row selection for the uncontrolled mode; falls back to `initialState.rowSelection`. |
| `onRowSelectionChange` | `(selection) => void` | — | Fires whenever the row selection changes, in both the controlled and uncontrolled modes. |
| `enableRowVirtualization` | `boolean` | `false` | Render only visible rows (plus overscan) — scales to very large data sets. Follows the page scroll when `autoHeight` is enabled. |
| `numFrozenColumns` | `number` | `0` | Freeze the first N visible data columns on the left. |
| `numFrozenRightColumns` | `number` | `0` | Freeze the last N visible data columns on the right, excluding any already frozen on the left. |
| `numFrozenRows` | `number` | `0` | Freeze the topmost N rows in place while the rest scroll; derived from the current row model (so it follows sorting). |
| `overscanRowCount` | `number` | `5` | Rows rendered above/below the viewport when virtualizing. |
| `columnVisibility` | `BP_VisibilityState` | — | Controlled column visibility (`true` = visible). Convenience alias for `state.columnVisibility`. |
| `enableRowResizing` | `boolean` | `false` | Drag the handle on a row header to resize that row. |
| `rowHeights` / `defaultRowHeights` | `Array<number \| undefined>` | — | Controlled / initial per-row heights; `undefined` falls back to `rowHeight`. |
| `onRowHeightChanged` | `(index, height) => void` | — | Fires continuously during a row-resize drag (and once when it ends). |
| `minRowHeight` / `maxRowHeight` | `number` | `6` / `100` | Clamps for row resizing. |
| `loadingOptions` | `TableLoadingOption[]` | `[]` | Renders skeleton placeholders: `CELLS`, `COLUMN_HEADERS`, `ROW_HEADERS`. |
| `htmlProps` | `HTMLPropsRef<HTMLDivElement>` | — | Standard HTML attributes spread onto the table's outer container `<div>`; `className` is merged with the container classes, and `ref` points at the container (not the scroll viewport). |
| `styleNonce` | `string` | — | CSP nonce for the inline stylesheet that links hovered rows across quadrants. |
| `enableRowHover` | `boolean` | `false` | Tint the row under the pointer across frozen and scrollable columns. |
| `enableCellHover` | `boolean` | `false` | Tint the data cell under the pointer. |

## Table styling

Set `--bp6-table-*` CSS custom properties on `:root` for all tables, or pass
`htmlProps={{ className: 'ledger-table' }}` to scope overrides to a single table.
The built stylesheet uses Blueprint defaults for any properties you omit.

```css
.ledger-table {
  --bp6-table-header-background-color: #eef4fb;
  --bp6-table-dark-header-background-color: #25344a;
  --bp6-table-cell-padding-horizontal: 12px;
  --bp6-table-cell-border-width: 2px;
}
```

The [shared Sass variables](src/styles/table/common/_variables.scss) list the property names
and their fallbacks. Use the `rowHeight` prop to change the row height used by table layout
and virtualization.

## Auto height

By default the table fills its parent with a fixed-height viewport and scrolls internally. Pass
`autoHeight` to size the container to the full height of its rows instead and let the page (or the
nearest scrolling ancestor) scroll vertically:

```tsx
<BP_Table data={rows} columns={columns} autoHeight />
```

The column headers and any frozen rows (`numFrozenRows`) are rendered in a sticky wrapper, so they
remain pinned to the top of the viewport while the table is in view. If your app has fixed chrome
above the table, offset the sticky headers with the `--bp6-table-sticky-header-top` CSS custom
property:

```css
.ledger-table {
  --bp6-table-sticky-header-top: 56px;
}
```

Horizontal scrolling still happens inside the table, so columns stay frozen on either edge.
Row virtualization (`enableRowVirtualization`) composes with
auto height: the virtualizer follows the page scroll and renders only the rows near the viewport,
while the table still reserves the full height of all rows. The mode also composes with
`withPagination`: each page renders at its natural height and the pagination bar follows it.

## Hover backgrounds

Pass `enableRowHover` to tint the row across frozen and scrollable columns, including the row number
and checkbox cells when shown. Pass `enableCellHover` to tint the data cell under the pointer. Both
effects are off by default and can be enabled independently. Row hover uses CSS `:has()`. The tints
layer over the existing background colors.

Pass `htmlProps={{ className: 'ledger-table' }}` to scope the colors to one table. Set either color
to `transparent` to disable its tint.

```css
.ledger-table {
  --bp6-table-row-hover-background: rgb(33 93 176 / 8%);
  --bp6-table-cell-hover-background: rgb(33 93 176 / 12%);
}
```

## Cell selection

A single selected cell shows its border without a background tint. Selecting
two or more cells adds the tint, including separate ranges and selections
spanning frozen areas. The focused-cell overlay only draws a border.

To enable clipboard copying, pass `<BP_Table data={data} columns={columns} enableCopyOnSelect />`.
Select a range and press Ctrl+C or Cmd+C. The table copies accessor values from the current page
in display order, with tabs between selected cells and newlines between selected rows.
Unselected cells and rows are skipped. Selected empty cells stay blank. This also works with row virtualization and with
`enableFocusedCell` turned off.

Cell-range selection is backed by TanStack Table's built-in
`cellSelectionFeature` plugin: the plugin owns the selection state and the
mouse interactions (drag selection, Shift-click extend, Ctrl/Cmd-click
multi-range include/exclude), and `BP_Table` layers the Blueprint experience on
top — the `selectedRegions` / `onSelection` / `selectionModes` props, full
row/column/table selection from the headers and corner menu, keyboard
navigation, and the `BP_MenuContext` API.

Things worth knowing:

- **Ranges are keyed by row and column ids**, so a selection follows its rows
  when the table is sorted or columns are reordered. Pair the table with
  `getRowId` for stable ids from your data. A range whose corners are
  filtered out or hidden stays in state (inert) and comes back when its rows
  or columns return.
- **Full-row/column/table selections are emulated** as ranges spanning all
  currently visible rows and/or columns. The cardinality is inferred back on
  read, so `onSelection` and `BP_MenuContext` still report `FULL_ROWS`,
  `FULL_COLUMNS`, and `FULL_TABLE` regions.
- **`selectedRegions` control** is translated to the plugin's
  `cellSelection` state; regions outside the current row/column counts are
  ignored. TanStack's native `state.cellSelection` / `onCellSelectionChange`
  also pass straight through for consumers that prefer the plugin's API.
- **Selection resets when `data` changes**, per the plugin's
  `autoResetCellSelection` (default `true`); pass `autoResetCellSelection: false`
  to keep ranges across data changes.
- The **focused cell** is the plugin's active cell (the anchor of the most
  recent range), reported through `onFocusedCell` / `onFocusedRegion`. Unlike
  the old custom implementation, it is not separately controllable.
- **Keyboard navigation** (arrow keys, Shift+arrows, Tab, Cmd/Ctrl+A, Escape)
  drives the plugin's `moveCellSelection` / `extendCellSelection` /
  `selectAllCells` / `resetCellSelection` APIs. `Tab` collapses the selection
  onto the neighboring cell.
- **Drags start on rendered cells only**: ghost cells and rows scrolled out of
  a virtualized window do not start or extend a drag.

## Storybook stories

| Story | What it demos |
| --- | --- |
| `Basic` | Minimal table with column reordering. |
| `AccountCellClicks` | Open account details from any data cell and style inactive rows. |
| `Clipboard / Cell Range`, `Separate Cells`, `Copy Disabled` | Try a rectangular or disjoint selection, paste the result, and inspect the copy and paste events in the on-screen log. |
| `RowDetails` | Expand a person to read their biography. |
| `ControlledRowDetails` | Control row details with the carets and expand-all or collapse-all buttons. |
| `ExpandingSubRows` | Expand a parent to see its child rows. |
| `ColumnGroups` | Nested column definitions on a second header row. |
| `Column Alignment/Amount Column` | Change `textAlign` and `verticalAlign` in Controls to align the Amount header and its values. |
| `Column Alignment/Cell Alignment` | Choose left, center, or right and top, center, or bottom in Controls. Both settings apply to column headers, row numbers, and body cells. |
| `Column Tabular Nums/Amount Columns` | Toggle `tabularNums` in Controls to render the Quantity, Unit Price, and Amount columns with `font-variant-numeric: tabular-nums`. |
| `Loading` | Skeleton placeholders in cells, column headers, and row headers. |
| `GhostCells` | Empty ghost cells fill leftover space when the table is smaller than its viewport. |
| `FocusSelection` | Click/drag selection, Ctrl/Cmd multi-range, row/column/corner-header selection, arrow-key focus, Shift+arrows, Cmd/Ctrl+A, Escape. |
| `RowHeadersDisabled` | `enableRowHeader={false}` hides the row-number column and the corner menu; the checkbox column is independent and still renders. |
| `RowSelection` | Uncontrolled checkbox row selection seeded by `defaultRowSelection`, with shift-click ranges, select-all, and a change listener. |
| `ControlledRowSelection` | Caller-owned `rowSelection` driven by toolbar buttons and the checkboxes. |
| `BodyContextMenu` | Right-click a cell for a custom Blueprint menu acting on the clicked cell or the current selection. |
| `Sorting` | Header chevron menu with Sort Asc / Sort Desc / Clear Sort. |
| `RowReordering` | Reorder rows with drag handles or the keyboard, including frozen and virtualized rows. |
| `ControlledSorting` | Sorting state owned by the caller via `state` / `onSortingChange`. |
| `RowVirtualization` | 10,000 rows with only visible rows rendered. |
| `ColumnVisibility` | Controlled column visibility with `enableHiding: false` support. |
| `RowResizing` | Uncontrolled row resizing with `defaultRowHeights`. |
| `ControlledRowResizing` | Row heights owned by the caller via `rowHeights` / `onRowHeightChanged`. |
| `EditableCells` | Custom cell renderers (Blueprint `InputGroup`, `Checkbox`, `Tag`) with `meta.bodyCellClassName` styling. |
| `Double Click to Edit / Input Types`, `Frozen And Virtualized` | Double-click editing for text, select, number, date, checkbox, and custom notes; draft saving/cancellation and a 1,000-row frozen/virtualized table. |
| `FrozenColumnsAndRows` | Frozen columns and rows with focus, selection, resizing, and cross-boundary reordering. |
| `FrozenRightColumns` | Freeze columns on either side with independent Storybook controls and virtualized rows. |
| `FrozenRightColumnsFullWidth` | A full-width table with three scrollable columns, two frozen columns on each side, and ghost cells filling unused space. |
| `FrozenColumnsVirtualized` | 10,000 rows with frozen columns/rows and row virtualization. |
| `FrozenColumnsWithGhostCells` | Ghost cells filling the leftover space around frozen rows/columns. |
| `AutoHeight` | Natural table height with the page scrolling and sticky headers/frozen rows. |
| `AutoHeightVirtualized` | 10,000 rows with `autoHeight`, row virtualization following the page scroll, and sticky headers. |
| `Pagination/ClientSide` | `withPagination(BP_Table)` slicing 240 rows client-side, with sorting (resets to page 1) and page-size control. |
| `Pagination/WithVirtualization` | Paginated pages of a 10,000-row data set, virtualized within the current page. |
| `Pagination/AutoHeight` | Paginated pages rendered at natural height with the page scrolling. |
| `Pagination/ManualPagination` | Server-side pagination with `manualPagination`, `pageCount` / `rowCount`, and controlled state. |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server. |
| `npm run build` | Type-check and build the publishable library (`dist/`: ESM + CJS bundles, `styles.css`, and `.d.ts` types). |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run ESLint. |
| `npm test` | Run the pinning tests with Node's built-in test runner (Node 22.18+). |
| `npm run storybook` | Start Storybook on port 6006. |
| `npm run build-storybook` | Build a static Storybook site. |

Publishing: `npm run build` runs automatically via `prepublishOnly` before
`npm publish`. The `dist/` directory is the only thing shipped in the npm
tarball.

## Tech stack & structure

- **React 18** + **TypeScript** + **Vite**
- [**@blueprintjs/core** v6](https://www.npmjs.com/package/@blueprintjs/core) — visual language, skins, and demo controls
- [**@tanstack/react-table** v9](https://www.npmjs.com/package/@tanstack/react-table) — headless table core
- [**@tanstack/react-virtual**](https://www.npmjs.com/package/@tanstack/react-virtual) — row virtualization
- **Storybook 8** — feature demos and development harness

```
src/
├── components/
│   ├── BP_Table.tsx            # Public component & props
│   ├── container/              # Scroll container and layout
│   ├── head/                   # Column headers, sort menu, reordering
│   ├── body/                   # Body cells, row headers, virtualization
│   ├── quadrant/               # Quadrant layout plumbing
│   ├── layers/                 # Resize/reorder guides and overlays
│   └── common/                 # Regions, dimensions, classes, contexts
├── hooks/                      # Focus/selection, reordering, resizing, virtualization
└── types.ts                    # Shared types (TableLoadingOption, BP_VisibilityState, …)
```

> `BP_Table` lives in `src/components/BP_Table.tsx` and is the single source of
> truth for the public API documented above; `src/index.ts` re-exports it as
> the package entry point.
