import { type ChangeEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import Accordion from 'react-bootstrap/Accordion';
import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import ButtonGroup from 'react-bootstrap/ButtonGroup';
import Card from 'react-bootstrap/Card';
import Form from 'react-bootstrap/Form';
import InputGroup from 'react-bootstrap/InputGroup';
import Stack from 'react-bootstrap/Stack';

import DragHandle, { useSortableRow } from '~/configuration-form/drag-handle';
import SortableList from '~/configuration-form/sortable-list';
import { addItem, moveItem, removeItem, updateItem } from '~/lib/list-utils';
import {
  normalizeSectionLayout,
  PAGE_LAYOUT_INHERIT,
  SECTION_LAYOUT_LABELS,
  SECTION_LAYOUTS,
} from '~/lib/page-layouts';
import {
  getMaxNotebookSections,
  MAX_INDEX_ONLY_SECTIONS,
  MAX_SECTION_PAGES,
  MAX_TABBED_SECTIONS,
  MIN_NOTEBOOK_SECTIONS,
  MIN_SECTION_PAGES,
  NOTEBOOK_INDEX_COLUMNS,
  type NotebookCoverStyle,
  type NotebookData,
  type NotebookIndexColumns,
  type NotebookSection,
  type NotebookTabPlacement,
  resizeNotebookSections,
} from '~/templates/notebook/config';
import { formatTopicNumber, getIndexLayoutMetrics } from '~/templates/notebook/layout';
import type { TemplateSettingsFormProps } from '~/templates/types';

const COVER_STYLE_OPTIONS: { value: NotebookCoverStyle; label: string }[] = [
  { value: 'minimal', label: 'Minimal cover' },
  { value: 'blank', label: 'Blank cover' },
  { value: 'none', label: 'No cover' },
];

const TAB_PLACEMENT_OPTIONS: { value: NotebookTabPlacement; label: string }[] = [
  { value: 'side', label: 'Side edge' },
  { value: 'top', label: 'Top bar' },
  { value: 'none', label: 'None (Index only)' },
];

const INDEX_COLUMN_LABELS: Record<NotebookIndexColumns, string> = {
  auto: 'Auto',
  1: '1 column',
  2: '2 columns',
};

const QUICK_TOPIC_COUNTS = [12, 30, 60, 100] as const;

function clampInt(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

interface DraftNumberInputProps {
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
}

function DraftNumberInput({ ariaLabel, value, min, max, onCommit }: DraftNumberInputProps) {
  const [draft, setDraft] = useState(String(value));
  const lastExternalValue = useRef(value);

  useEffect(() => {
    if (lastExternalValue.current !== value) {
      lastExternalValue.current = value;
      setDraft(String(value));
    }
  }, [value]);

  const commitValue = (raw: string, restoreIfEmpty: boolean) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      if (restoreIfEmpty) {
        setDraft(String(value));
      }
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      if (restoreIfEmpty) {
        setDraft(String(value));
      }
      return;
    }

    const clamped = clampInt(parsed, min, max);
    if (restoreIfEmpty) {
      setDraft(String(clamped));
    }
    if (parsed >= min && parsed <= max && Number.isInteger(parsed)) {
      lastExternalValue.current = clamped;
      onCommit(clamped);
    } else if (restoreIfEmpty) {
      lastExternalValue.current = clamped;
      onCommit(clamped);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setDraft(next);
    commitValue(next, false);
  };

  const handleBlur = () => {
    commitValue(draft, true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitValue(draft, true);
      event.currentTarget.blur();
    }
  };

  return (
    <Form.Control
      type="number"
      inputMode="numeric"
      aria-label={ariaLabel}
      min={min}
      max={max}
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}

interface SortableSectionCardProps {
  index: number;
  totalTopics: number;
  section: NotebookSection;
  canRemove: boolean;
  onChange: (id: string, changes: Partial<Omit<NotebookSection, 'id'>>) => void;
  onRemove: (id: string) => void;
}

function SortableSectionCard({ index, totalTopics, section, canRemove, onChange, onRemove }: SortableSectionCardProps) {
  const { attributes, listeners, setNodeRef, style } = useSortableRow(section.id);
  const code = formatTopicNumber(index, totalTopics);

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="mb-2 shadow-none">
        <Card.Body className="p-2">
          <InputGroup size="sm" className="mb-2">
            <DragHandle attributes={attributes} listeners={listeners} />
            <InputGroup.Text className="fw-semibold">{code}</InputGroup.Text>
            <Form.Control
              aria-label="Topic title"
              placeholder="Blank (write by hand)"
              value={section.title}
              onChange={(event) => onChange(section.id, { title: event.target.value })}
            />
            <Form.Control
              aria-label="Tab label"
              placeholder={code}
              maxLength={10}
              style={{ maxWidth: 80 }}
              value={section.shortLabel}
              onChange={(event) => onChange(section.id, { shortLabel: event.target.value })}
            />
            <Button
              variant="outline-danger"
              disabled={!canRemove}
              onClick={() => onRemove(section.id)}
              title="Remove topic"
            >
              Remove
            </Button>
          </InputGroup>
          <div className="d-flex gap-2">
            <Form.Select
              size="sm"
              aria-label="Topic page template"
              value={section.layout}
              onChange={(event) => onChange(section.id, { layout: normalizeSectionLayout(event.target.value) })}
            >
              {SECTION_LAYOUTS.map((layout) => (
                <option key={layout} value={layout}>
                  {SECTION_LAYOUT_LABELS[layout]}
                </option>
              ))}
            </Form.Select>
            <InputGroup size="sm" style={{ maxWidth: 140 }}>
              <DraftNumberInput
                ariaLabel="Topic page count"
                min={MIN_SECTION_PAGES}
                max={MAX_SECTION_PAGES}
                value={section.pageCount}
                onCommit={(pageCount) => onChange(section.id, { pageCount })}
              />
              <InputGroup.Text>pages</InputGroup.Text>
            </InputGroup>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}

function NotebookSettingsForm({ base, data, onChange }: TemplateSettingsFormProps<NotebookData>) {
  const firstPageCount = data.sections[0]?.pageCount ?? 10;
  const [bulkPageCount, setBulkPageCount] = useState(firstPageCount);
  const [showIndividualEditor, setShowIndividualEditor] = useState(false);
  const lastFirstPageCount = useRef(firstPageCount);

  useEffect(() => {
    if (lastFirstPageCount.current !== firstPageCount) {
      lastFirstPageCount.current = firstPageCount;
      setBulkPageCount(firstPageCount);
    }
  }, [firstPageCount]);

  const metrics = getIndexLayoutMetrics(base, data);
  const maxSections = getMaxNotebookSections(data.tabPlacement);
  const isIndexOnly = data.tabPlacement === 'none';
  const tabsLockedByCount = data.sections.length > MAX_TABBED_SECTIONS;
  const canAddSection = data.sections.length < maxSections;
  const canRemoveSection = data.sections.length > MIN_NOTEBOOK_SECTIONS;
  const shouldCollapseList = data.sections.length > MAX_TABBED_SECTIONS && !showIndividualEditor;

  const handleSectionChange = (id: string, changes: Partial<Omit<NotebookSection, 'id'>>) => {
    onChange((prev) => ({
      ...prev,
      sections: updateItem(prev.sections, id, changes),
    }));
  };

  const handleSectionRemove = (id: string) => {
    onChange((prev) => ({
      ...prev,
      sections: prev.sections.length > MIN_NOTEBOOK_SECTIONS ? removeItem(prev.sections, id) : prev.sections,
    }));
  };

  const handleSectionMove = (oldId: string | number, newId: string | number) => {
    onChange((prev) => ({
      ...prev,
      sections: moveItem(prev.sections, oldId, newId),
    }));
  };

  const handleSectionAdd = () => {
    onChange((prev) => {
      if (prev.sections.length >= getMaxNotebookSections(prev.tabPlacement)) {
        return prev;
      }
      return {
        ...prev,
        sections: addItem(prev.sections, {
          title: '',
          shortLabel: '',
          pageCount: bulkPageCount,
          layout: PAGE_LAYOUT_INHERIT,
        }),
      };
    });
  };

  const handleTopicCountChange = (targetCount: number) => {
    onChange((prev) => {
      const nextSections = resizeNotebookSections(prev.sections, targetCount, bulkPageCount, MAX_INDEX_ONLY_SECTIONS);
      return {
        ...prev,
        tabPlacement: nextSections.length > MAX_TABBED_SECTIONS ? 'none' : prev.tabPlacement,
        sections: nextSections,
      };
    });
  };

  const handleApplyBulkPages = () => {
    const clamped = clampInt(bulkPageCount, MIN_SECTION_PAGES, MAX_SECTION_PAGES);
    lastFirstPageCount.current = clamped;
    setBulkPageCount(clamped);
    onChange((prev) => ({
      ...prev,
      sections: prev.sections.map((section) => ({ ...section, pageCount: clamped })),
    }));
  };

  return (
    <>
      <Accordion.Item eventKey="notebook-layout">
        <Accordion.Header>Notebook cover &amp; tabs</Accordion.Header>
        <Accordion.Body>
          <Stack gap={3}>
            <Form.Group>
              <Form.Label className="mt-0">Cover page</Form.Label>
              <ButtonGroup className="w-100 mt-1" aria-label="Cover page style">
                {COVER_STYLE_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    variant={data.coverStyle === option.value ? 'primary' : 'outline-secondary'}
                    onClick={() => onChange((prev) => ({ ...prev, coverStyle: option.value }))}
                  >
                    {option.label}
                  </Button>
                ))}
              </ButtonGroup>
            </Form.Group>

            {data.coverStyle === 'minimal' && (
              <>
                <Form.Group controlId="notebookTitle">
                  <Form.Label className="mt-0">Cover title (optional)</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Leave blank to write by hand"
                    value={data.title}
                    onChange={(event) => onChange((prev) => ({ ...prev, title: event.target.value }))}
                  />
                </Form.Group>

                <Form.Group controlId="notebookSubtitle">
                  <Form.Label className="mt-0">Cover subtitle (optional)</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Optional subtitle"
                    value={data.subtitle}
                    onChange={(event) => onChange((prev) => ({ ...prev, subtitle: event.target.value }))}
                  />
                </Form.Group>
              </>
            )}

            <Form.Group>
              <Form.Label className="mt-0">Navigation tabs</Form.Label>
              <ButtonGroup className="w-100 mt-1" aria-label="Navigation tabs placement">
                {TAB_PLACEMENT_OPTIONS.map((option) => {
                  const isDisabled = tabsLockedByCount && option.value !== 'none';
                  return (
                    <Button
                      key={option.value}
                      disabled={isDisabled}
                      variant={data.tabPlacement === option.value ? 'primary' : 'outline-secondary'}
                      onClick={() => onChange((prev) => ({ ...prev, tabPlacement: option.value }))}
                    >
                      {option.label}
                    </Button>
                  );
                })}
              </ButtonGroup>
              <Form.Text className="text-muted">
                {tabsLockedByCount
                  ? `Side and top tabs support up to ${MAX_TABBED_SECTIONS} topics. Use 'None (Index only)' for up to ${MAX_INDEX_ONLY_SECTIONS} topics.`
                  : `Side edge tabs sit opposite the toolbar (up to ${MAX_TABBED_SECTIONS} topics). Switch to 'None (Index only)' for up to ${MAX_INDEX_ONLY_SECTIONS} topics.`}
              </Form.Text>
            </Form.Group>

            <div>
              <Form.Check
                id="notebookShowIndex"
                type="checkbox"
                label="Include writable Index page"
                checked={data.showIndex}
                onChange={(event) => onChange((prev) => ({ ...prev, showIndex: event.target.checked }))}
              />
              <Form.Check
                id="notebookShowSectionHeader"
                type="checkbox"
                label="Show compact topic header"
                checked={data.showSectionHeader}
                onChange={(event) => onChange((prev) => ({ ...prev, showSectionHeader: event.target.checked }))}
              />
              <Form.Check
                id="notebookShowPageNumbers"
                type="checkbox"
                label="Show page numbers in topic header"
                disabled={!data.showSectionHeader}
                checked={data.showPageNumbers}
                onChange={(event) => onChange((prev) => ({ ...prev, showPageNumbers: event.target.checked }))}
              />
            </div>

            {data.showIndex && (
              <Form.Group>
                <Form.Label className="d-flex justify-content-between align-items-center mt-0">
                  <span>Index columns</span>
                  <small className="text-muted fw-normal">
                    {metrics.indexPageCount} {metrics.indexPageCount === 1 ? 'page' : 'pages'} · {metrics.rowsPerPage}{' '}
                    topics/page
                  </small>
                </Form.Label>
                <ButtonGroup className="w-100 mt-1" aria-label="Index columns">
                  {NOTEBOOK_INDEX_COLUMNS.map((value) => (
                    <Button
                      key={String(value)}
                      variant={data.indexColumns === value ? 'primary' : 'outline-secondary'}
                      onClick={() => onChange((prev) => ({ ...prev, indexColumns: value }))}
                    >
                      {INDEX_COLUMN_LABELS[value]}
                    </Button>
                  ))}
                </ButtonGroup>
              </Form.Group>
            )}
          </Stack>
        </Accordion.Body>
      </Accordion.Item>

      <Accordion.Item eventKey="notebook-sections">
        <Accordion.Header>
          <span className="me-2">Topics &amp; pages</span>
          <Badge bg="secondary" className="fw-normal">
            {data.sections.length} topics · {metrics.totalPages} pages
          </Badge>
        </Accordion.Header>
        <Accordion.Body>
          <Stack gap={2} className="mb-3">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <InputGroup size="sm" style={{ maxWidth: 195 }}>
                <InputGroup.Text>Topics</InputGroup.Text>
                <DraftNumberInput
                  ariaLabel="Number of topics"
                  min={MIN_NOTEBOOK_SECTIONS}
                  max={MAX_INDEX_ONLY_SECTIONS}
                  value={data.sections.length}
                  onCommit={handleTopicCountChange}
                />
              </InputGroup>
              <ButtonGroup size="sm" aria-label="Quick topic count presets">
                {QUICK_TOPIC_COUNTS.map((count) => (
                  <Button
                    key={count}
                    variant={data.sections.length === count ? 'primary' : 'outline-secondary'}
                    onClick={() => handleTopicCountChange(count)}
                  >
                    {count}
                  </Button>
                ))}
              </ButtonGroup>
            </div>
            <div className="d-flex align-items-center gap-2">
              <InputGroup size="sm" style={{ maxWidth: 210 }}>
                <InputGroup.Text>Pages / topic</InputGroup.Text>
                <DraftNumberInput
                  ariaLabel="Bulk pages per topic"
                  min={MIN_SECTION_PAGES}
                  max={MAX_SECTION_PAGES}
                  value={bulkPageCount}
                  onCommit={setBulkPageCount}
                />
              </InputGroup>
              <Button variant="outline-secondary" size="sm" onClick={handleApplyBulkPages}>
                Apply to all
              </Button>
            </div>
            {!isIndexOnly && (
              <Form.Text className="text-muted">
                Picking 30, 60, or 100 automatically switches Navigation tabs to None (Index only).
              </Form.Text>
            )}
          </Stack>

          {data.sections.length > MAX_TABBED_SECTIONS && (
            <Button
              variant="outline-secondary"
              size="sm"
              className="w-100 mb-2"
              onClick={() => setShowIndividualEditor((prev) => !prev)}
            >
              {showIndividualEditor
                ? `Hide individual topics (${data.sections.length})`
                : `Customize individual topics (${data.sections.length})`}
            </Button>
          )}

          {!shouldCollapseList && (
            <>
              <SortableList
                items={data.sections}
                emptyMessage="Add at least one topic."
                onMove={handleSectionMove}
                renderItem={(section) => (
                  <SortableSectionCard
                    key={section.id}
                    index={data.sections.findIndex((item) => item.id === section.id)}
                    totalTopics={data.sections.length}
                    section={section}
                    canRemove={canRemoveSection}
                    onChange={handleSectionChange}
                    onRemove={handleSectionRemove}
                  />
                )}
              />
              <Button
                variant="outline-primary"
                size="sm"
                className="w-100 mt-2"
                disabled={!canAddSection}
                onClick={handleSectionAdd}
              >
                Add topic ({data.sections.length} / {maxSections})
              </Button>
            </>
          )}

          <Form.Text className="text-muted d-block mt-2">
            Leave titles blank to write them by hand on the Index and topic pages. Each topic&apos;s ← Index link jumps
            straight back to the exact Index page that lists it.
          </Form.Text>
        </Accordion.Body>
      </Accordion.Item>
    </>
  );
}

export default NotebookSettingsForm;
