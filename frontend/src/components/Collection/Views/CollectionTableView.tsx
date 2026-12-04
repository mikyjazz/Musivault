import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectionItem, SortColumn, SortOrder } from '../../../types/collection.types';
import type { CustomFieldDefinition } from '../../../types/customFields.types';
import {
    BASE_TABLE_COLUMNS,
    customFieldIdFromColumn,
    tableColumnWidthRem,
    type TableColumnKey,
} from '../../../constants/tableColumns';
import { useCurrency } from '../../../hooks/useCurrency';
import { renderCollectionCell } from './CollectionCell';

interface CollectionTableViewProps {
    items: CollectionItem[];
    onItemClick: (item: CollectionItem) => void;
    onSort: (column: SortColumn) => void;
    getSortIcon: (column: SortColumn) => SortOrder | 'none';
    /** What to draw, in order. Comes from the user's saved preferences. */
    columns: TableColumnKey[];
    /** Only the definitions still present on this instance become custom columns. */
    customFields: CustomFieldDefinition[];
}

const SortIcon: React.FC<{ state: SortOrder | 'none' }> = ({ state }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        className="inline-block h-3.5 w-3.5 ml-0.5 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8.25 9L12 5.25 15.75 9"
            className={state === 'asc' ? 'opacity-100' : 'opacity-30'}
        />
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8.25 15L12 18.75 15.75 15"
            className={state === 'desc' ? 'opacity-100' : 'opacity-30'}
        />
    </svg>
);

const CollectionTableView: React.FC<CollectionTableViewProps> = ({
    items,
    onItemClick,
    onSort,
    getSortIcon,
    columns,
    customFields
}) => {
    const { t, i18n } = useTranslation();
    const { formatValue } = useCurrency();

    const customFieldNames = new Map(customFields.map((field) => [field._id, field.name]));
    const tableWidthRem = columns.reduce((sum, key) => sum + tableColumnWidthRem(key, customFields), 0);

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
        const sortKey = baseColumn?.sortKey;
        if (!sortKey) {
            return <th key={key}>{label}</th>;
        }

        return (
            <th
                key={key}
                className="cursor-pointer hover:bg-base-200"
                onClick={() => onSort(sortKey)}
            >
                {label} <SortIcon state={getSortIcon(sortKey)} />
            </th>
        );
    };

    const renderCell = (item: CollectionItem, key: TableColumnKey) =>
        renderCollectionCell({ item, column: key, t, language: i18n.language, formatValue });

    return (
        <div className="overflow-x-auto">
            {/* table-fixed with an explicit colgroup: left to itself the browser
                re-measures every column from its content, so a long format or label
                shifted the whole row out of line with its neighbours. */}
            <table className="table table-fixed w-full" style={{ minWidth: `${tableWidthRem}rem` }}>
                <colgroup>
                    {columns.map((key) => (
                        <col key={key} style={{ width: `${tableColumnWidthRem(key, customFields)}rem` }} />
                    ))}
                </colgroup>
                <thead>
                    <tr>{columns.map(renderHeader)}</tr>
                </thead>
                <tbody>
                    {items.map((item) => (
                        <tr
                            key={item._id}
                            onClick={() => onItemClick(item)}
                            className="group hover:bg-base-300 cursor-pointer"
                        >
                            {columns.map((key) => (
                                <td key={key}>{renderCell(item, key)}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default CollectionTableView;
