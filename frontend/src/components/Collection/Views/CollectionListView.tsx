import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectionItem } from '../../../types/collection.types';
import type { CustomFieldDefinition } from '../../../types/customFields.types';
import {
    BASE_TABLE_COLUMNS,
    CUSTOM_COLUMN_MAX_WIDTH_REM,
    DEFAULT_LIST_COLUMNS,
    customFieldIdFromColumn,
    normalizeListColumns,
    tableColumnWidthRem,
    type TableColumnKey,
} from '../../../constants/tableColumns';
import { useCurrency } from '../../../hooks/useCurrency';
import { renderCollectionCell } from './CollectionCell';

/**
 * The list keeps its original proportions for the columns it always showed.
 * Optional columns get fixed widths wide enough for localized headers; the album
 * stays flexible so it absorbs extra space instead of stretching every column.
 */
const LIST_BASE_WIDTH_REM: Partial<Record<TableColumnKey, number>> = {
    // Wide enough for the "Copertina" header and the 3rem thumbnail.
    cover: 6,
    album: 14,
    format: 14,
    year: 5,
    price: 7,
    label: 10,
    catalogNumber: 12,
    genres: 9,
    addedAt: 8,
    mediaCondition: 12,
    sleeveCondition: 12,
};

interface CollectionListViewProps {
    groupedItems: Record<string, CollectionItem[]>;
    onItemClick: (item: CollectionItem) => void;
    /** What to draw, in order. Falls back to the columns the list always showed. */
    columns?: TableColumnKey[];
    customFields?: CustomFieldDefinition[];
}

/**
 * One table for the whole collection, with the artist as a band across it.
 *
 * Previously each artist got its own <table>, so every group sized its columns
 * independently and the album titles landed at a different x on each band. A
 * single table with fixed widths keeps every row on the same grid, and the
 * header only has to be read once.
 */
const CollectionListView: React.FC<CollectionListViewProps> = ({
    groupedItems,
    onItemClick,
    columns,
    customFields = []
}) => {
    const { t, i18n } = useTranslation();
    const { formatValue } = useCurrency();

    // The cover and the album title are not optional: the list is unusable
    // without them, so they are restored even if a selection left them out.
    const visibleColumns =
        columns && columns.length > 0
            ? normalizeListColumns(columns, customFields)
            : DEFAULT_LIST_COLUMNS;
    const customFieldNames = new Map(customFields.map((field) => [field._id, field.name]));
    const columnWidthRem = (key: TableColumnKey) => {
        const base = LIST_BASE_WIDTH_REM[key];
        if (base) return base;

        const configured = tableColumnWidthRem(key, customFields);
        const customFieldId = customFieldIdFromColumn(key);
        if (!customFieldId) return configured;

        // Unlike the table, only the album grows with the window here, so a
        // custom column must be wide enough for its own header from the start.
        const name = customFieldNames.get(customFieldId) ?? '';
        const headerWidthRem = name.length * 0.55 + 2;
        return Math.min(CUSTOM_COLUMN_MAX_WIDTH_REM, Math.max(configured, headerWidthRem));
    };
    // The album is the flexible column: it takes the space left by the others,
    // so a wide window does not stretch every column proportionally.
    const tableMinWidthRem = visibleColumns.reduce(
        (sum, key) => sum + (key === 'album' ? 0 : columnWidthRem(key)),
        columnWidthRem('album')
    );

    const renderHeader = (key: TableColumnKey) => {
        const customFieldId = customFieldIdFromColumn(key);
        const baseColumn = BASE_TABLE_COLUMNS.find((column) => column.key === key);

        if (customFieldId) {
            const name = customFieldNames.get(customFieldId) ?? '';
            return (
                <th key={key}>
                    <span className="block truncate" title={name}>{name}</span>
                </th>
            );
        }

        const label = t(baseColumn?.labelKey ?? '');
        return (
            <th key={key} className={key === 'price' ? 'text-right' : undefined} title={label}>
                <span className="block truncate">{label}</span>
            </th>
        );
    };

    return (
        <div className="overflow-x-auto">
            <table className="table table-fixed w-full" style={{ minWidth: `${tableMinWidthRem}rem` }}>
                <colgroup>
                    {visibleColumns.map((key) =>
                        key === 'album'
                            ? <col key={key} />
                            : <col key={key} style={{ width: `${columnWidthRem(key)}rem` }} />
                    )}
                </colgroup>
                <thead>
                    <tr>{visibleColumns.map(renderHeader)}</tr>
                </thead>
                <tbody>
                    {Object.entries(groupedItems).map(([artist, items]) => (
                        <React.Fragment key={artist}>
                            <tr className="bg-base-200">
                                <th colSpan={visibleColumns.length} className="text-base font-bold text-base-content">
                                    {artist}
                                    <span className="ml-2 font-normal text-sm text-base-content/50">
                                        {items.length}
                                    </span>
                                </th>
                            </tr>
                            {items.map((item) => (
                                <tr
                                    key={item._id}
                                    onClick={() => onItemClick(item)}
                                    className="hover:bg-base-300 cursor-pointer"
                                >
                                    {visibleColumns.map((key) => (
                                        <td
                                            key={key}
                                            className={key === 'price' ? 'text-right tabular-nums' : undefined}
                                        >
                                            {renderCollectionCell({
                                                item,
                                                column: key,
                                                t,
                                                language: i18n.language,
                                                formatValue,
                                                variant: 'list'
                                            })}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default CollectionListView;
