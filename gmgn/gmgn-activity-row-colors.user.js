// ==UserScript==
// @name         GMGN 活动表格买卖行改色
// @namespace    https://gmgn.ai/
// @version      0.1.4
// @description  将 GMGN 活动表格中的买入行文字改为白色，卖出行文字改为红色。
// @author       Codex
// @match        https://gmgn.ai/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const STYLE_ID = 'gmgn-activity-row-colors-style';
  const BUY_CLASS = 'gmgn-activity-row-buy';
  const SELL_CLASS = 'gmgn-activity-row-sell';
  const BUY_TEXT = '买入';
  const SELL_TEXT = '卖出';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      div[role="tabpanel"][id$="-panel-activity"] .${BUY_CLASS} :is(div, span, a, p, td) {
        color: #ffffff !important;
      }

      div[role="tabpanel"][id$="-panel-activity"] .${SELL_CLASS} :is(div, span, a, p, td) {
        color: #f26682 !important;
      }

      div[data-sentry-component="MakerTags"] [data-sentry-element="UserTagImg"] {
        width: 22px !important;
        height: 22px !important;
      }

      div[data-sentry-component="MakerTags"] [data-sentry-element="UserTagImg"] img {
        width: 22px !important;
        height: 22px !important;
      }

      div[data-sentry-element="UserTagImgs"][width="12"],
      div[data-sentry-element="UserTagImgs"][width="12px"],
      div[data-sentry-element="UserTagImgs"][height="12"],
      div[data-sentry-element="UserTagImgs"][height="12px"],
      div[data-sentry-element="UserTagImgs"][style*="width: 12px"],
      div[data-sentry-element="UserTagImgs"][style*="height: 12px"] {
        width: 22px !important;
        height: 22px !important;
      }

      svg[width="12"],
      svg[width="12px"],
      svg[height="12"],
      svg[height="12px"],
      svg[style*="width: 12px"],
      svg[style*="height: 12px"] {
        width: 22px !important;
        height: 22px !important;
      }
    `;

    document.head.appendChild(style);
  }

  function getActivityPanels() {
    return Array.from(
      document.querySelectorAll('div[role="tabpanel"][id$="-panel-activity"]')
    );
  }

  function getRowType(row) {
    const typeNode = Array.from(row.querySelectorAll('div, span, a')).find(
      (node) => {
        const text = node.textContent?.trim();
        return text === BUY_TEXT || text === SELL_TEXT;
      }
    );

    return typeNode?.textContent?.trim() ?? '';
  }

  function findRows(panel) {
    return Array.from(
      panel.querySelectorAll('.g-table-body [data-sentry-component="ItemView"]')
    );
  }

  function updateRows() {
    for (const panel of getActivityPanels()) {
      for (const row of findRows(panel)) {
        row.classList.remove(BUY_CLASS, SELL_CLASS);

        const type = getRowType(row);
        if (type === BUY_TEXT) {
          row.classList.add(BUY_CLASS);
        } else if (type === SELL_TEXT) {
          row.classList.add(SELL_CLASS);
        }
      }
    }
  }

  function debounce(fn, delay) {
    let timer = null;

    return function debounced() {
      window.clearTimeout(timer);
      timer = window.setTimeout(fn, delay);
    };
  }

  function startObserver() {
    const refresh = debounce(updateRows, 50);
    const observer = new MutationObserver(refresh);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    refresh();
  }

  injectStyle();
  updateRows();
  startObserver();
})();
