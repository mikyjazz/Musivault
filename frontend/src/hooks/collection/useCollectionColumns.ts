import { useCallback, useEffect, useRef, useState } from 'react';
import { getPreferences, updatePreferences } from '../../api/preferences';
import { getCustomFields } from '../../api/customFields';
import {
    DEFAULT_LIST_COLUMNS,
    DEFAULT_TABLE_COLUMNS,
    listColumnsFromPreference,
    normalizeListColumns,
    normalizeTableColumns,
    tableColumnsFromPreference,
    type TableColumnKey,
} from '../../constants/tableColumns';
import type { CustomFieldDefinition } from '../../types/customFields.types';

/**
 * Loads the visible columns of the collection table and list from the user's
 * preferences and keeps them in sync. The two views have their own selection,
 * because the list groups by artist and starts from a shorter set of columns.
 * Custom-field definitions travel with them because a column is only usable
 * while its field still exists.
 *
 * Saves are chained rather than fired in parallel: each request carries the
 * whole selection for one view, so an earlier answer landing last would
 * silently undo the user's latest tick.
 */
export function useCollectionColumns(enabled = true, onSaveError?: () => void) {
    const [tableColumns, setTableColumns] = useState<TableColumnKey[]>(() => [...DEFAULT_TABLE_COLUMNS]);
    const [listColumns, setListColumns] = useState<TableColumnKey[]>(() => [...DEFAULT_LIST_COLUMNS]);
    const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>([]);
    const [isLoading, setIsLoading] = useState(enabled);

    const saveChain = useRef<Promise<unknown>>(Promise.resolve());
    const onSaveErrorRef = useRef(onSaveError);

    useEffect(() => {
        onSaveErrorRef.current = onSaveError;
    }, [onSaveError]);

    useEffect(() => {
        if (!enabled) {
            setCustomFields([]);
            setTableColumns([...DEFAULT_TABLE_COLUMNS]);
            setListColumns([...DEFAULT_LIST_COLUMNS]);
            setIsLoading(false);
            return;
        }

        let cancelled = false;
        setIsLoading(true);

        // AllSettled on purpose: losing the custom fields must not also lose the
        // base columns the user chose, and vice versa.
        Promise.allSettled([getPreferences(), getCustomFields()]).then(([prefsResult, fieldsResult]) => {
            if (cancelled) return;

            const fields = fieldsResult.status === 'fulfilled' ? fieldsResult.value : [];
            const prefs = prefsResult.status === 'fulfilled' ? prefsResult.value : null;

            setCustomFields(fields);
            setTableColumns(tableColumnsFromPreference(prefs?.tableColumns, fields));
            setListColumns(listColumnsFromPreference(prefs?.listColumns, fields));
            setIsLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [enabled]);

    const persist = useCallback((patch: { tableColumns?: TableColumnKey[]; listColumns?: TableColumnKey[] }) => {
        saveChain.current = saveChain.current
            .catch(() => undefined)
            .then(() => updatePreferences(patch))
            .catch((error) => {
                console.error('Failed to save the collection columns:', error);
                onSaveErrorRef.current?.();
            });
    }, []);

    const changeTableColumns = useCallback(
        (next: TableColumnKey[]) => {
            const ordered = normalizeTableColumns(next, customFields);
            // A table with no columns would look broken; the UI disables the
            // last tick, and this guard keeps a stale event from getting there.
            if (ordered.length === 0) return;

            setTableColumns(ordered);
            persist({ tableColumns: ordered });
        },
        [customFields, persist]
    );

    const changeListColumns = useCallback(
        (next: TableColumnKey[]) => {
            const ordered = normalizeListColumns(next, customFields);
            if (ordered.length === 0) return;

            setListColumns(ordered);
            persist({ listColumns: ordered });
        },
        [customFields, persist]
    );

    const resetTableColumns = useCallback(() => {
        setTableColumns([...DEFAULT_TABLE_COLUMNS]);
        // An empty preference means "use the defaults", so columns added to the
        // app later show up for users who never customised anything.
        persist({ tableColumns: [] });
    }, [persist]);

    const resetListColumns = useCallback(() => {
        setListColumns([...DEFAULT_LIST_COLUMNS]);
        persist({ listColumns: [] });
    }, [persist]);

    return {
        tableColumns,
        listColumns,
        customFields,
        isLoading,
        changeTableColumns,
        changeListColumns,
        resetTableColumns,
        resetListColumns
    };
}
