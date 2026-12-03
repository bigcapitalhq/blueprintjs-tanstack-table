import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import classNames from 'classnames';
import { TABLE_CELL_EDITOR, TABLE_EDITABLE_CELL } from '../common/classes.ts';
import { useTableSelection } from '../common/table-selection-context.ts';

export type BP_CellEditorProps<TValue> = {
  value: TValue;
  /** Updates the draft without changing the table's data. */
  onChange: (value: TValue) => void;
  /** Saves the current draft and returns to display mode. */
  confirm: () => void;
  /** Discards the draft and returns to display mode. */
  cancel: () => void;
};

export type BP_EditableCellProps<TValue> = {
  value: TValue;
  /** Called once when a changed draft is confirmed. The caller owns the data. */
  onConfirm: (value: TValue) => void;
  renderEditor: (props: BP_CellEditorProps<TValue>) => ReactNode;
  /** Formatted display value. Defaults to the value converted to a string. */
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  /** Set to false for portaled editors and call confirm/cancel explicitly. @default true */
  confirmOnBlur?: boolean;
};

/** Displays an ordinary cell value until activated by double-click, Enter, or Space. */
export function BP_EditableCell<TValue>({
  value,
  onConfirm,
  renderEditor,
  children,
  disabled = false,
  className,
  'aria-label': ariaLabel,
  confirmOnBlur = true,
}: BP_EditableCellProps<TValue>) {
  const focusContainer = useTableSelection()?.focusContainer;
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => value);
  const draftRef = useRef(value);
  const activeRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const displayRef = useRef<HTMLButtonElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (isEditing) {
      const control = editorRef.current?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"], [contenteditable="true"]',
      );
      control?.focus();
      if (control instanceof HTMLInputElement && control.type === 'text') {
        control.select();
      }
    } else if (restoreFocusRef.current) {
      if (focusContainer) {
        focusContainer();
      } else {
        displayRef.current?.focus();
      }
      restoreFocusRef.current = false;
    }
  }, [focusContainer, isEditing]);

  const save = () => {
    // Enter and explicit confirmation can also trigger blur when the editor unmounts.
    if (!activeRef.current) return;
    activeRef.current = false;
    setIsEditing(false);
    if (!disabled && !Object.is(draftRef.current, value)) {
      onConfirm(draftRef.current);
    }
  };

  const confirm = () => {
    restoreFocusRef.current = true;
    save();
  };

  const cancel = () => {
    activeRef.current = false;
    restoreFocusRef.current = true;
    setIsEditing(false);
  };

  const startEditing = () => {
    draftRef.current = value;
    setDraft(() => value);
    activeRef.current = true;
    setIsEditing(true);
  };

  if (!isEditing) {
    return (
      <button
        ref={displayRef}
        type="button"
        className={classNames(TABLE_EDITABLE_CELL, className)}
        aria-label={ariaLabel}
        disabled={disabled}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.stopPropagation();
          }
        }}
        onClick={(event) => {
          event.stopPropagation();
          // Keyboard and assistive-technology activation have no pointer click count.
          if (event.detail === 0) startEditing();
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          startEditing();
        }}
      >
        <span>{children ?? String(value ?? '')}</span>
      </button>
    );
  }

  return (
    <div
      ref={editorRef}
      className={classNames(TABLE_CELL_EDITOR, className)}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => {
        event.stopPropagation();
        // Keep focus while clicking editor content such as a checkbox's label.
        const control = event.target instanceof Element
          ? event.target.closest('input, select, textarea, button, a[href], [tabindex], [contenteditable="true"]')
          : null;
        if (!control || !event.currentTarget.contains(control)) {
          event.preventDefault();
        }
      }}
      onClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        if (confirmOnBlur && !event.currentTarget.contains(event.relatedTarget)) {
          save();
        }
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
        const handlesEnter = event.target instanceof HTMLElement &&
          event.target.closest('textarea, button, a, [role="button"], [contenteditable="true"]') != null;
        if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        } else if (event.key === 'Enter' && !handlesEnter) {
          event.preventDefault();
          confirm();
        }
      }}
    >
      {renderEditor({
        value: draft,
        onChange: (nextValue) => {
          draftRef.current = nextValue;
          setDraft(() => nextValue);
        },
        confirm,
        cancel,
      })}
    </div>
  );
}
