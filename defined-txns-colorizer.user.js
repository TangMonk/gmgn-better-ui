// ==UserScript==
// @name         Defined.fi Txns Colorizer
// @namespace    https://defined.fi/
// @version      0.1.0
// @description  将 Defined.fi 的 txns 表格里 Sell 行改成红色，Buy 行改成白色。
// @author       Codex
// @match        https://defined.fi/*
// @match        https://www.defined.fi/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const STYLE_ID = 'dw-defined-txns-colorizer-style';
  const BUY_CLASS = 'dw-defined-txns-buy-row';
  const SELL_CLASS = 'dw-defined-txns-sell-row';
  const BUY_SIGNATURES = [
    ['M7 7h10v10', 'M7 17 17 7'],
    ['M7 7h10v10', 'M7 17L17 7'],
  ];
  const SELL_SIGNATURES = [
    ['m7 7 10 10', 'M17 7v10H7'],
    ['M7 7l10 10', 'M17 7v10H7'],
    ['m7 7 10 10', 'M17 7V17H7'],
  ];

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .${SELL_CLASS}, .${SELL_CLASS} * {
        color: #e53935 !important;
      }

      .${BUY_CLASS}, .${BUY_CLASS} * {
        color: #ffffff !important;
      }

      .${SELL_CLASS} img,
      .${SELL_CLASS} canvas,
      .${SELL_CLASS} video,
      .${BUY_CLASS} img,
      .${BUY_CLASS} canvas,
      .${BUY_CLASS} video {
        filter: none !important;
      }
    `;

    document.head.appendChild(style);
  }

  function normalizePath(path) {
    return (path.getAttribute('d') || '').replace(/\s+/g, ' ').trim();
  }

  function matchesSignature(paths, signatures) {
    return signatures.some((signature) =>
      signature.every((expected) =>
        paths.some((actual) => actual.startsWith(expected))
      )
    );
  }

  function findTxnIcon(row) {
    const sentryIcon = row.querySelector('[data-sentry-element="TransactionType"] svg');
    if (sentryIcon) {
      return sentryIcon;
    }

    const firstCell = row.firstElementChild;
    return firstCell ? firstCell.querySelector('svg') : null;
  }

  function getRowType(row) {
    const icon = findTxnIcon(row);
    if (!icon) {
      return null;
    }

    const paths = Array.from(icon.querySelectorAll('path'), normalizePath);
    if (!paths.length) {
      return null;
    }

    if (matchesSignature(paths, SELL_SIGNATURES)) {
      return 'sell';
    }

    if (matchesSignature(paths, BUY_SIGNATURES)) {
      return 'buy';
    }

    return null;
  }

  function isTxnRow(row) {
    if (!(row instanceof HTMLElement)) {
      return false;
    }

    if (row.getAttribute('role') === 'rowgroup') {
      return false;
    }

    if (
      row.classList.contains('ReactVirtualized__Grid__innerScrollContainer') ||
      row.matches('.ReactVirtualized__Grid__innerScrollContainer')
    ) {
      return false;
    }

    const isVirtualizedRow =
      row.parentElement?.classList.contains('ReactVirtualized__Grid__innerScrollContainer') &&
      row.style.position === 'absolute' &&
      row.style.width;

    if (!isVirtualizedRow && !row.matches('[data-sentry-component="renderRow"]')) {
      return false;
    }

    return Boolean(
      findTxnIcon(row) &&
      row.querySelector('a[href*="/wallet/"]') &&
      row.querySelector('a[href*="/tx/"]')
    );
  }

  function cleanupMisclassifiedRows(root = document) {
    root.querySelectorAll(`.${BUY_CLASS}, .${SELL_CLASS}`).forEach((node) => {
      if (!isTxnRow(node)) {
        node.classList.remove(BUY_CLASS, SELL_CLASS);
      }
    });
  }

  function paintRow(row) {
    if (!isTxnRow(row)) {
      return;
    }

    row.classList.remove(BUY_CLASS, SELL_CLASS);

    const rowType = getRowType(row);
    if (rowType === 'sell') {
      row.classList.add(SELL_CLASS);
    } else if (rowType === 'buy') {
      row.classList.add(BUY_CLASS);
    }
  }

  function scan(root = document) {
    cleanupMisclassifiedRows(root);

    const selector = [
      '[data-sentry-component="renderRow"]',
      '[role="grid"] .ReactVirtualized__Grid__innerScrollContainer > div',
    ].join(', ');

    root.querySelectorAll(selector).forEach(paintRow);
  }

  function handleMutations(mutations) {
    let needsFullScan = false;

    for (const mutation of mutations) {
      if (mutation.type !== 'childList') {
        continue;
      }

      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }

        if (isTxnRow(node)) {
          paintRow(node);
          return;
        }

        if (node.querySelector('[role="grid"], [data-sentry-component="renderRow"]')) {
          needsFullScan = true;
        }
      });
    }

    if (needsFullScan) {
      scan();
    }
  }

  ensureStyle();
  scan();

  const observer = new MutationObserver(handleMutations);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
