// ==UserScript==
// @name         GMGN 活动表格买卖行改色
// @namespace    https://gmgn.ai/
// @version      0.1.0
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
      #rc-tabs-1-panel-activity .${BUY_CLASS} :is(div, span, a, p, td) {
        color: #ffffff !important;
      }

      #rc-tabs-1-panel-activity .${SELL_CLASS} :is(div, span, a, p, td) {
        color: #f26682 !important;
      }
    `;

    document.head.appendChild(style);
  }

  function getActivityPanel() {
    return document.querySelector('#rc-tabs-1-panel-activity');
  }

  function getRowType(row) {
    const directChildren = Array.from(row.children);

    for (const child of directChildren) {
      const text = child.textContent?.trim();
      if (text === BUY_TEXT || text === SELL_TEXT) {
        return text;
      }
    }

    const typeNode = Array.from(row.querySelectorAll('div, span, a'))
      .find((node) => {
        const text = node.textContent?.trim();
        return text === BUY_TEXT || text === SELL_TEXT;
      });

    return typeNode?.textContent?.trim() ?? '';
  }

  function findRows(panel) {
    return Array.from(panel.querySelectorAll('div'))
      .filter((node) => {
        if (!(node instanceof HTMLDivElement)) {
          return false;
        }

        if (node.children.length < 4) {
          return false;
        }

        const type = getRowType(node);
        return type === BUY_TEXT || type === SELL_TEXT;
      });
  }

  function updateRows() {
    const panel = getActivityPanel();
    if (!panel) {
      return;
    }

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
