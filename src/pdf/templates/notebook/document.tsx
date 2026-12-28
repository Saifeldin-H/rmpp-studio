import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';

import { type ColorTheme, getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import { resolveSectionLayout } from '~/lib/page-layouts';
import { NOTO_SANS_CJK } from '~/pdf/lib/fonts';
import PageShell from '~/pdf/primitives/page-shell';
import RuledArea from '~/pdf/primitives/ruled-area';
import { TAB_BAR_SIDE_WIDTH, TAB_BAR_TOP_HEIGHT, type TabItem } from '~/pdf/primitives/tab-bar';
import { getContentDimensions, pageStyle } from '~/pdf/styles';
import { getSectionTabLabel, type NotebookData, type NotebookSection } from '~/templates/notebook/config';
import {
  formatTopicNumber,
  getIndexLayoutMetrics,
  INDEX_ROW_HEIGHT,
  type IndexLayoutMetrics,
  PREVIEW_MAX_TOPICS,
} from '~/templates/notebook/layout';
import type { PdfDocumentProps } from '~/templates/types';

const NOTEBOOK_COVER_ID = 'notebook-cover';
const SECTION_HEADER_HEIGHT = 30;
const CONTENT_VERTICAL_PADDING = 8;

function indexPageId(pageNum: number) {
  return `notebook-index-${pageNum}`;
}

function sectionPageId(sectionId: string, pageNumber: number) {
  return `sec-${sectionId}-p${pageNumber}`;
}

function buildTabs(data: NotebookData, activeId: string): TabItem[] {
  if (data.tabPlacement === 'none') {
    return [];
  }

  const tabs: TabItem[] = [];
  if (data.showIndex) {
    tabs.push({
      id: indexPageId(1),
      shortCode: 'IDX',
      label: '',
      targetId: indexPageId(1),
      active: activeId === indexPageId(1),
    });
  }

  data.sections.forEach((section, index) => {
    tabs.push({
      id: section.id,
      shortCode: formatTopicNumber(index, data.sections.length),
      label: getSectionTabLabel(section),
      targetId: sectionPageId(section.id, 1),
      active: activeId === section.id,
    });
  });

  return tabs;
}

function createCoverStyles(theme: ColorTheme, isLeftHanded: boolean, isLandscape: boolean) {
  return StyleSheet.create({
    wrapper: {
      flex: 1,
      flexDirection: isLeftHanded ? 'row-reverse' : 'row',
      backgroundColor: '#FFFFFF',
    },
    spine: {
      width: 20,
      borderRight: isLeftHanded ? 'none' : `1.5 solid ${theme.border}`,
      borderLeft: isLeftHanded ? `1.5 solid ${theme.border}` : 'none',
      backgroundColor: theme.accentSoft,
    },
    main: {
      flex: 1,
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 22,
      paddingVertical: 28,
      position: 'relative',
    },
    labelBox: {
      width: '90%',
      minHeight: isLandscape ? 210 : 250,
      border: `1.5 solid ${theme.border}`,
      borderRadius: 6,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
    },
    labelAccentStrip: {
      height: 18,
      backgroundColor: theme.accent,
    },
    labelBody: {
      flex: 1,
      paddingHorizontal: 24,
      paddingVertical: 30,
      justifyContent: 'center',
      alignItems: 'center',
    },
    title: {
      fontSize: 38,
      lineHeight: 1.18,
      fontWeight: 'bold',
      color: theme.accent,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 17,
      lineHeight: 1.3,
      color: theme.textMuted,
      textAlign: 'center',
      marginTop: 12,
    },
    writeLine: {
      width: '100%',
      height: 46,
      borderBottom: `1 solid ${theme.borderSubtle}`,
    },
    indexJump: {
      position: 'absolute',
      bottom: 24,
      right: isLeftHanded ? undefined : 28,
      left: isLeftHanded ? 28 : undefined,
      fontSize: 9,
      fontWeight: 'bold',
      textDecoration: 'none',
      color: theme.textMuted,
    },
  });
}

function createIndexStyles(theme: ColorTheme, isThreeDigit: boolean) {
  return StyleSheet.create({
    container: {
      flex: 1,
      flexDirection: 'column',
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 14,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingBottom: 8,
      borderBottom: `1.5 solid ${theme.border}`,
      marginBottom: 8,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'baseline',
    },
    heading: {
      fontSize: 18,
      fontWeight: 'bold',
      letterSpacing: 1,
      color: theme.accent,
    },
    pageSub: {
      fontSize: 9,
      color: theme.textMuted,
      marginLeft: 8,
    },
    summary: {
      fontSize: 8.5,
      color: theme.textMuted,
    },
    pager: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    pagerArrow: {
      fontSize: 10,
      fontWeight: 'bold',
      color: theme.textMuted,
      textDecoration: 'none',
      paddingHorizontal: 4,
    },
    pagerArrowHidden: {
      opacity: 0,
    },
    pagerPill: {
      minWidth: 16,
      height: 16,
      borderRadius: 2,
      backgroundColor: theme.accentSoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 2,
      paddingHorizontal: 4,
      textDecoration: 'none',
    },
    pagerPillActive: {
      backgroundColor: theme.accent,
    },
    pagerPillText: {
      fontSize: 7.5,
      fontWeight: 'bold',
      color: theme.text,
    },
    pagerPillTextActive: {
      color: theme.accentText,
    },
    columnsRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    column: {
      flex: 1,
      flexDirection: 'column',
      minWidth: 0,
    },
    columnSpacer: {
      width: 18,
      flexShrink: 0,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      height: INDEX_ROW_HEIGHT,
      minHeight: INDEX_ROW_HEIGHT,
      paddingVertical: 4,
      textDecoration: 'none',
      color: theme.text,
    },
    bulletDash: {
      fontSize: 10,
      color: theme.textMuted,
      marginRight: 4,
      width: 7,
    },
    badge: {
      minWidth: isThreeDigit ? 26 : 21,
      height: 17,
      borderRadius: 2,
      backgroundColor: theme.accent,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 3,
      marginRight: 8,
    },
    badgeText: {
      fontSize: 7.5,
      fontWeight: 'bold',
      color: theme.accentText,
    },
    lineArea: {
      flex: 1,
      minWidth: 0,
      justifyContent: 'flex-end',
      paddingBottom: 2,
    },
    rowTitle: {
      fontSize: 10,
      fontWeight: 'bold',
      color: theme.text,
      maxLines: 1,
      textOverflow: 'ellipsis',
      borderBottom: `0.75 dotted ${theme.borderSubtle}`,
      paddingBottom: 2,
    },
    writeLine: {
      width: '100%',
      height: 14,
      borderBottom: `0.75 dotted ${theme.borderSubtle}`,
    },
  });
}

function createSectionStyles(theme: ColorTheme, isLeftHanded: boolean, isThreeDigit: boolean) {
  return StyleSheet.create({
    header: {
      height: SECTION_HEADER_HEIGHT,
      minHeight: SECTION_HEADER_HEIGHT,
      flexDirection: isLeftHanded ? 'row-reverse' : 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 10,
      borderBottom: `1 solid ${theme.border}`,
      backgroundColor: '#FFFFFF',
    },
    headerLeft: {
      flexDirection: isLeftHanded ? 'row-reverse' : 'row',
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    headerRight: {
      flexDirection: isLeftHanded ? 'row-reverse' : 'row',
      alignItems: 'center',
      flexShrink: 0,
      marginLeft: isLeftHanded ? 0 : 8,
      marginRight: isLeftHanded ? 8 : 0,
    },
    indexLink: {
      fontSize: 8,
      fontWeight: 'bold',
      textTransform: 'uppercase',
      textDecoration: 'none',
      color: theme.textMuted,
      marginRight: isLeftHanded ? 0 : 8,
      marginLeft: isLeftHanded ? 8 : 0,
    },
    badge: {
      minWidth: isThreeDigit ? 26 : 21,
      backgroundColor: theme.accent,
      borderRadius: 2,
      paddingHorizontal: 4,
      paddingVertical: 2,
      alignItems: 'center',
      marginRight: isLeftHanded ? 0 : 6,
      marginLeft: isLeftHanded ? 6 : 0,
    },
    badgeText: {
      fontSize: 7.5,
      fontWeight: 'bold',
      color: theme.accentText,
    },
    sectionTitle: {
      fontSize: 12.5,
      fontWeight: 'bold',
      color: theme.accent,
      maxLines: 1,
      textOverflow: 'ellipsis',
    },
    blankTitleLine: {
      flex: 1,
      height: 15,
      borderBottom: `0.75 solid ${theme.borderSubtle}`,
      marginHorizontal: 4,
    },
    navArrow: {
      fontSize: 11,
      fontWeight: 'bold',
      textDecoration: 'none',
      color: theme.textMuted,
      paddingHorizontal: 4,
    },
    hiddenArrow: {
      opacity: 0,
    },
    pageNumber: {
      fontSize: 8.5,
      color: theme.textMuted,
      marginLeft: isLeftHanded ? 0 : 4,
      marginRight: isLeftHanded ? 4 : 0,
    },
    body: {
      flex: 1,
      paddingTop: 4,
      paddingBottom: 4,
      minHeight: 0,
    },
  });
}

class NotebookPdfDocument extends React.Component<PdfDocumentProps<NotebookData>> {
  renderCoverPage(theme: ColorTheme) {
    const { base, data } = this.props;
    if (data.coverStyle === 'none') {
      return null;
    }

    if (data.coverStyle === 'blank') {
      return (
        <Page key={NOTEBOOK_COVER_ID} id={NOTEBOOK_COVER_ID} size={getPageSizeInPoints(base)} wrap={false}>
          <View style={pageStyle(base, theme)} />
        </Page>
      );
    }

    const isLandscape = base.orientation === 'landscape';
    const styles = createCoverStyles(theme, base.isLeftHanded, isLandscape);
    const hasTitle = data.title.trim().length > 0;
    const hasSubtitle = data.subtitle.trim().length > 0;

    return (
      <Page key={NOTEBOOK_COVER_ID} id={NOTEBOOK_COVER_ID} size={getPageSizeInPoints(base)} wrap={false}>
        <View style={pageStyle(base, theme)}>
          <View style={styles.wrapper}>
            <View style={styles.spine} />
            <View style={styles.main}>
              <View style={styles.labelBox}>
                <View style={styles.labelAccentStrip} />
                <View style={styles.labelBody}>
                  {hasTitle ? (
                    <>
                      <Text style={styles.title}>{data.title}</Text>
                      {hasSubtitle && <Text style={styles.subtitle}>{data.subtitle}</Text>}
                    </>
                  ) : (
                    <>
                      <View style={styles.writeLine} />
                      <View style={styles.writeLine} />
                      {!isLandscape && <View style={styles.writeLine} />}
                    </>
                  )}
                </View>
              </View>
              {data.showIndex && (
                <Link src={'#' + indexPageId(1)} style={styles.indexJump}>
                  Index →
                </Link>
              )}
            </View>
          </View>
        </View>
      </Page>
    );
  }

  renderIndexRow(
    section: NotebookSection,
    globalIndex: number,
    styles: ReturnType<typeof createIndexStyles>,
    totalTopics: number,
    isPreview: boolean,
  ) {
    const hasTitle = section.title.trim().length > 0;
    const isTargetRendered = !isPreview || globalIndex < PREVIEW_MAX_TOPICS;
    const rowContent = (
      <>
        <Text style={styles.bulletDash}>–</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{formatTopicNumber(globalIndex, totalTopics)}</Text>
        </View>
        <View style={styles.lineArea}>
          {hasTitle ? <Text style={styles.rowTitle}>{section.title}</Text> : <View style={styles.writeLine} />}
        </View>
      </>
    );

    if (isTargetRendered) {
      return (
        <Link key={section.id} src={'#' + sectionPageId(section.id, 1)} style={styles.row}>
          {rowContent}
        </Link>
      );
    }

    return (
      <View key={section.id} style={styles.row}>
        {rowContent}
      </View>
    );
  }

  renderIndexPages(theme: ColorTheme, metrics: IndexLayoutMetrics) {
    const { base, data, isPreview } = this.props;
    if (!data.showIndex) {
      return [];
    }

    const totalTopics = data.sections.length;
    const isThreeDigit = totalTopics >= 100;
    const styles = createIndexStyles(theme, isThreeDigit);
    const tabs = buildTabs(data, indexPageId(1));
    const pages: React.ReactElement[] = [];

    for (let pageNum = 1; pageNum <= metrics.indexPageCount; pageNum++) {
      const startIndex = (pageNum - 1) * metrics.rowsPerPage;
      const chunk = data.sections.slice(startIndex, startIndex + metrics.rowsPerPage);
      const hasPrev = pageNum > 1;
      const hasNext = pageNum < metrics.indexPageCount;
      const leftChunk = metrics.columns === 2 ? chunk.slice(0, metrics.rowsPerColumn) : chunk;
      const rightChunk = metrics.columns === 2 ? chunk.slice(metrics.rowsPerColumn) : [];

      pages.push(
        <PageShell
          key={indexPageId(pageNum)}
          id={indexPageId(pageNum)}
          base={base}
          tabs={tabs}
          tabPlacement={data.tabPlacement}
        >
          <View style={styles.container}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Text style={styles.heading}>INDEX</Text>
                {metrics.indexPageCount > 1 && (
                  <Text style={styles.pageSub}>
                    {pageNum} / {metrics.indexPageCount}
                  </Text>
                )}
              </View>
              {metrics.indexPageCount > 1 ? (
                <View style={styles.pager}>
                  {hasPrev ? (
                    <Link src={'#' + indexPageId(pageNum - 1)} style={styles.pagerArrow}>
                      «
                    </Link>
                  ) : (
                    <Text style={[styles.pagerArrow, styles.pagerArrowHidden]}>«</Text>
                  )}
                  {Array.from({ length: metrics.indexPageCount }, (_, i) => {
                    const p = i + 1;
                    const isActive = p === pageNum;
                    return isActive ? (
                      <View key={p} style={[styles.pagerPill, styles.pagerPillActive]}>
                        <Text style={[styles.pagerPillText, styles.pagerPillTextActive]}>{p}</Text>
                      </View>
                    ) : (
                      <Link key={p} src={'#' + indexPageId(p)} style={styles.pagerPill}>
                        <Text style={styles.pagerPillText}>{p}</Text>
                      </Link>
                    );
                  })}
                  {hasNext ? (
                    <Link src={'#' + indexPageId(pageNum + 1)} style={styles.pagerArrow}>
                      »
                    </Link>
                  ) : (
                    <Text style={[styles.pagerArrow, styles.pagerArrowHidden]}>»</Text>
                  )}
                </View>
              ) : (
                <Text style={styles.summary}>
                  {totalTopics} {totalTopics === 1 ? 'topic' : 'topics'} · {metrics.totalPages} pages
                </Text>
              )}
            </View>

            <View style={styles.columnsRow}>
              <View style={styles.column}>
                {leftChunk.map((section, idx) =>
                  this.renderIndexRow(section, startIndex + idx, styles, totalTopics, isPreview),
                )}
              </View>
              {metrics.columns === 2 && (
                <>
                  <View style={styles.columnSpacer} />
                  <View style={styles.column}>
                    {rightChunk.map((section, idx) =>
                      this.renderIndexRow(
                        section,
                        startIndex + metrics.rowsPerColumn + idx,
                        styles,
                        totalTopics,
                        isPreview,
                      ),
                    )}
                  </View>
                </>
              )}
            </View>
          </View>
        </PageShell>,
      );
    }

    return pages;
  }

  renderSectionPages(
    section: NotebookSection,
    sectionIndex: number,
    theme: ColorTheme,
    availableHeight: number,
    metrics: IndexLayoutMetrics,
  ) {
    const { base, data, isPreview } = this.props;
    const totalTopics = data.sections.length;
    const styles = createSectionStyles(theme, base.isLeftHanded, totalTopics >= 100);
    const tabs = buildTabs(data, section.id);
    const renderedCount = isPreview ? 1 : section.pageCount;
    const badgeLabel = formatTopicNumber(sectionIndex, totalTopics);
    const targetIndexPage = Math.floor(sectionIndex / metrics.rowsPerPage) + 1;
    const hasTitle = section.title.trim().length > 0;
    const effectiveLayout = resolveSectionLayout(section.layout, base.lineStyle);
    const pages: React.ReactElement[] = [];

    for (let pageNum = 1; pageNum <= renderedCount; pageNum++) {
      const hasPrev = pageNum > 1;
      const hasNext = pageNum < renderedCount;

      pages.push(
        <PageShell
          key={sectionPageId(section.id, pageNum)}
          id={sectionPageId(section.id, pageNum)}
          base={base}
          tabs={tabs}
          tabPlacement={data.tabPlacement}
        >
          {data.showSectionHeader && (
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                {data.showIndex && (
                  <Link src={'#' + indexPageId(targetIndexPage)} style={styles.indexLink}>
                    ← Index
                  </Link>
                )}
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badgeLabel}</Text>
                </View>
                {hasTitle ? (
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                ) : (
                  <View style={styles.blankTitleLine} />
                )}
              </View>
              <View style={styles.headerRight}>
                {renderedCount > 1 &&
                  (hasPrev ? (
                    <Link src={'#' + sectionPageId(section.id, pageNum - 1)} style={styles.navArrow}>
                      «
                    </Link>
                  ) : (
                    <Text style={[styles.navArrow, styles.hiddenArrow]}>«</Text>
                  ))}
                {data.showPageNumbers && (
                  <Text style={styles.pageNumber}>
                    Page {pageNum} / {section.pageCount}
                  </Text>
                )}
                {renderedCount > 1 &&
                  (hasNext ? (
                    <Link src={'#' + sectionPageId(section.id, pageNum + 1)} style={styles.navArrow}>
                      »
                    </Link>
                  ) : (
                    <Text style={[styles.navArrow, styles.hiddenArrow]}>»</Text>
                  ))}
              </View>
            </View>
          )}
          <View style={styles.body}>
            <RuledArea
              layout={effectiveLayout}
              lineSettings={base}
              availableHeight={availableHeight}
              isLeftHanded={base.isLeftHanded}
              colorTheme={theme}
            />
          </View>
        </PageShell>,
      );
    }

    return pages;
  }

  render() {
    const { base, data, isPreview } = this.props;
    const theme = getColorTheme(base.colorTheme);
    const metrics = getIndexLayoutMetrics(base, data);
    const tabBarMeta =
      data.tabPlacement === 'top'
        ? { placement: 'top' as const, size: TAB_BAR_TOP_HEIGHT }
        : data.tabPlacement === 'side'
          ? { placement: 'side' as const, size: TAB_BAR_SIDE_WIDTH }
          : undefined;
    const { contentHeight } = getContentDimensions(base, tabBarMeta);
    const headerReserve = data.showSectionHeader ? SECTION_HEADER_HEIGHT : 0;
    const availableHeight = Math.max(base.lineHeightPixels, contentHeight - headerReserve - CONTENT_VERTICAL_PADDING);

    const renderedSections = isPreview ? data.sections.slice(0, PREVIEW_MAX_TOPICS) : data.sections;

    const docStyles = StyleSheet.create({
      document: {
        fontFamily: [base.fontFamily, NOTO_SANS_CJK],
      },
    });

    return (
      <Document style={docStyles.document}>
        {this.renderCoverPage(theme)}
        {this.renderIndexPages(theme, metrics)}
        {renderedSections.flatMap((section, index) =>
          this.renderSectionPages(section, index, theme, availableHeight, metrics),
        )}
      </Document>
    );
  }
}

export default NotebookPdfDocument;
