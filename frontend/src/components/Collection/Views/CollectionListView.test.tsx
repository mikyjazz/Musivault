import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import CollectionListView from './CollectionListView';
import type { CollectionItem } from '../../../types/collection.types';
import type { CustomFieldDefinition } from '../../../types/customFields.types';
import { customColumnKey, type TableColumnKey } from '../../../constants/tableColumns';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
        i18n: { language: 'en' },
    }),
}));

vi.mock('../../../hooks/useCurrency', () => ({
    useCurrency: () => ({ formatValue: (value: number) => `$${value}` }),
}));

const binder: CustomFieldDefinition = {
    _id: 'field-binder',
    name: 'Binder',
    type: 'text',
    order: 0,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
};

const item: CollectionItem = {
    _id: 'item-1',
    album: {
        _id: 'album-1',
        title: 'Kind of Blue',
        artist: 'Miles Davis',
        cover_image: '',
        thumb: '',
        year: '1959',
        styles: ['Jazz', 'Modal'],
        labels: [{ name: 'Columbia', catno: 'CL 1355' }],
    },
    format: { name: 'Vinyl', descriptions: [], text: '' },
    customFields: { 'field-binder': 'Shelf A' },
    addedAt: '2024-01-02T00:00:00.000Z',
};

const renderList = (columns: TableColumnKey[]) =>
    render(
        <CollectionListView
            groupedItems={{ 'Miles Davis': [item] }}
            onItemClick={vi.fn()}
            columns={columns}
            customFields={[binder]}
        />
    );

describe('CollectionListView columns', () => {
    it('draws the artist band and only the selected columns', () => {
        renderList(['album', 'year']);

        expect(screen.getByText('Miles Davis')).toBeInTheDocument();
        expect(screen.getByText('common.album')).toBeInTheDocument();
        expect(screen.getByText('common.year')).toBeInTheDocument();
        expect(screen.queryByText('stats.value')).not.toBeInTheDocument();
        expect(screen.queryByText('album.cover')).not.toBeInTheDocument();
    });

    it('can add a custom field as a column', () => {
        renderList(['album', customColumnKey(binder._id)]);

        expect(screen.getByText('Binder')).toBeInTheDocument();
        expect(screen.getByText('Shelf A')).toBeInTheDocument();
    });
});
