import React from 'react';
import type { TFunction } from 'i18next';
import type { CollectionItem } from '../../../types/collection.types';
import { getItemValue } from '../../../utils/itemValue';
import { stripDiscogsSuffix } from '../../../utils/formatters';
import { normalizeCustomFieldValues } from '../../../utils/customFields';
import { getImageUrl } from '../../../utils/imageUrl';
import { revealIfCached } from '../../../utils/imageReveal';
import { customFieldIdFromColumn, type TableColumnKey } from '../../../constants/tableColumns';
import FormatVerificationBadge from '../../Common/FormatVerificationBadge';
import FormatColorBadge from '../../Common/FormatColorBadge';

/** Both collection views draw the same fields; only a few cells are styled differently. */
export type CollectionCellVariant = 'table' | 'list';

interface RenderCollectionCellOptions {
    item: CollectionItem;
    column: TableColumnKey;
    t: TFunction;
    language: string;
    formatValue: (value: number) => string;
    variant?: CollectionCellVariant;
}

const emptyCell = () => <span className="text-base-content/30">—</span>;

/**
 * The body of one collection cell. Shared by the table and the list so a column
 * looks and behaves the same whichever view is drawing it.
 */
export function renderCollectionCell({
    item,
    column,
    t,
    language,
    formatValue,
    variant = 'table'
}: RenderCollectionCellOptions): React.ReactNode {
    switch (column) {
        case 'cover':
            return (
                <div className="w-12 h-12 rounded-field overflow-hidden bg-base-300">
                    <img
                        ref={revealIfCached}
                        src={getImageUrl(item.album.thumb || item.album.cover_image)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover opacity-0 transition-opacity duration-300"
                        onLoad={(e) => { e.currentTarget.classList.remove('opacity-0'); }}
                    />
                </div>
            );
        case 'artist':
            return (
                <div className="font-bold truncate" title={item.album.artist}>
                    {item.album.artist}
                </div>
            );
        case 'album':
            return (
                <div
                    className={`truncate ${variant === 'list' ? 'font-bold' : 'font-semibold'}`}
                    title={item.album.title}
                >
                    {item.album.title}
                </div>
            );
        case 'format':
            return (
                <>
                    <div className="flex min-w-0 items-center gap-2">
                        {variant === 'list' ? (
                            <span className="font-semibold truncate">{item.format.name}</span>
                        ) : (
                            <div className="badge badge-secondary min-w-0 max-w-full" title={item.format.name}>
                                <span className="min-w-0 truncate">{item.format.name}</span>
                            </div>
                        )}
                        <FormatVerificationBadge verification={item.formatVerification} />
                    </div>
                    {item.format.text && item.format.text !== item.format.name && (
                        <div className={variant === 'list' ? 'mt-1' : 'mt-1.5'}>
                            <FormatColorBadge
                                text={item.format.text}
                                maxChars={20}
                                className="text-xs min-h-5 py-0.5"
                                title={item.format.text}
                            />
                        </div>
                    )}
                </>
            );
        case 'label': {
            const label = item.album.labels?.[0]?.name;
            return label ? (
                <span className="text-sm truncate block" title={label}>
                    {stripDiscogsSuffix(label)}
                </span>
            ) : emptyCell();
        }
        case 'catalogNumber': {
            const catalogNumber = item.album.labels?.[0]?.catno;
            return catalogNumber ? (
                <span className="text-sm truncate block tabular-nums" title={catalogNumber}>
                    {catalogNumber}
                </span>
            ) : emptyCell();
        }
        case 'year':
            return <span className="tabular-nums">{item.album.year || t('common.na')}</span>;
        case 'genres': {
            const styles = item.album.styles?.filter(Boolean) ?? [];
            return styles.length > 0 ? (
                <span className="text-sm truncate block" title={styles.join(', ')}>
                    {styles.join(', ')}
                </span>
            ) : emptyCell();
        }
        case 'addedAt':
            return (
                <span className="tabular-nums">
                    {new Date(item.addedAt).toLocaleDateString(language)}
                </span>
            );
        case 'price': {
            const value = getItemValue(item);
            return value > 0 ? (
                <span className="font-semibold">{formatValue(value)}</span>
            ) : emptyCell();
        }
        case 'mediaCondition':
            return item.mediaCondition ? (
                <span className="badge badge-ghost badge-sm">{item.mediaCondition}</span>
            ) : emptyCell();
        case 'sleeveCondition':
            return item.sleeveCondition ? (
                <span className="badge badge-ghost badge-sm">{item.sleeveCondition}</span>
            ) : emptyCell();
        default: {
            const fieldId = customFieldIdFromColumn(column);
            const value = fieldId ? normalizeCustomFieldValues(item.customFields)[fieldId] : '';
            return value ? (
                <span className="text-sm truncate block" title={value}>{value}</span>
            ) : emptyCell();
        }
    }
}
