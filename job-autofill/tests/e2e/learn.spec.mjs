import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { launch, openPopup, runAutofill } from './harness.mjs';

const helperJson = (h, name) => {
  try { return JSON.parse(readFileSync(path.join(h.helper.home, name), 'utf8')); } catch (_) { return null; }
};

test('learning: answers typed into fields AutoFill left empty fill the next form', async () => {
  const h = await launch();
  try {
    await h.pair();
    const p = h.page;
    await p.goto(h.fixtureUrl('learn.html'));
    await runAutofill(p);
    await expect(p.locator('#first')).toHaveValue('Jordan');
    for (const id of ['#zip', '#years', '#ssn']) await expect(p.locator(id)).toHaveValue('');

    // The user fills the gaps AutoFill left; each change goes to the helper.
    await p.locator('#zip').fill('02139');
    await p.locator('#years').fill('6');
    await p.locator('#ssn').fill('123-45-6789');
    await p.locator('#heard').selectOption('ref');
    await p.getByLabel('No', { exact: true }).check();
    await p.locator('#first').focus(); // blurs the last text field so it fires change
    await expect.poll(() => helperJson(h, 'learned.json')?.questions).toEqual({
      'years of it support experience': '6',
      'how did you hear about us': 'Referral',
      'can you work on site three days a week': 'No',
    });
    await expect.poll(() => helperJson(h, 'profile.json')?.zip).toBe('02139');
    for (const f of readdirSync(h.helper.home)) {
      expect(readFileSync(path.join(h.helper.home, f), 'latin1'), f).not.toContain('123-45-6789');
    }

    // A fresh form on another site: the learned answers come back green, the SSN never does.
    await p.goto(h.fixtureUrl('learn.html', 'B'));
    const run = await runAutofill(p);
    await expect(p.locator('#zip')).toHaveValue('02139');
    await expect(p.locator('#years')).toHaveValue('6');
    await expect(p.locator('#heard')).toHaveValue('ref');
    await expect(p.locator('input[name=onsite][value=n]')).toBeChecked();
    await expect(p.locator('#ssn')).toHaveValue('');
    await expect(p.locator('#years')).toHaveAttribute('title', 'AutoFill: From your earlier answer');
    expect(run.counts.yellow).toBe(0);
  } finally {
    await h.close();
  }
});

test('learning: a paragraph answer is remembered and reuses as yellow', async () => {
  const h = await launch();
  try {
    await h.pair();
    const p = h.page;
    await p.goto(h.fixtureUrl('learn-paragraph.html'));
    await runAutofill(p);
    const paragraph = 'I want to join Northwind because its support team treats every ticket as a chance to fix the root cause. '.repeat(3).trim();
    await p.locator('#why').fill(paragraph);
    await p.locator('#first').focus(); // blur the textarea so its change fires
    await expect.poll(() => helperJson(h, 'learned.json')?.questions?.['why do you want to work at northwind']).toBe(paragraph);
    await p.goto(h.fixtureUrl('learn-paragraph.html', 'B'));
    const run = await runAutofill(p);
    await expect(p.locator('#why')).toHaveValue(paragraph);
    await expect(p.locator('#why')).toHaveAttribute('title', 'AutoFill: From your earlier answer — check it fits this job');
    expect(run.counts.yellow).toBeGreaterThan(0);
  } finally {
    await h.close();
  }
});

test('learning: unanswered questions reach the popup and can be answered there', async () => {
  const h = await launch();
  try {
    await h.pair();
    const p = h.page;
    await p.goto(h.fixtureUrl('learn-paragraph.html'));
    await runAutofill(p);
    await expect.poll(() => Object.keys(helperJson(h, 'questions.json') || {})).toContain('why do you want to work at northwind');
    const { popup } = await openPopup(p);
    const listed = await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'QUESTIONS' }));
    expect(listed.questions.some((q) => q.question === 'why do you want to work at northwind')).toBe(true);
    expect(await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'LEARN', entry: { key: '', question: 'why do you want to work at northwind', value: 'Because Northwind fixes root causes.' } }))).not.toHaveProperty('error');
    await popup.close();
    await p.goto(h.fixtureUrl('learn-paragraph.html', 'B'));
    await runAutofill(p);
    await expect(p.locator('#why')).toHaveValue('Because Northwind fixes root causes.');
  } finally {
    await h.close();
  }
});

test('learning: radio groups in per-option wrappers learn the question, never the option', async () => {
  const h = await launch();
  try {
    await h.pair();
    const p = h.page;
    await p.goto(h.fixtureUrl('learn-radio.html'));
    await runAutofill(p);
    await p.locator('input[name=auth][value=y]').check();
    await p.locator('input[name=g][value=m]').check();
    await expect.poll(() => helperJson(h, 'learned.json')?.questions).toEqual({
      'have you worked for northwind previously': 'Yes',
    });
    await p.goto(h.fixtureUrl('learn-radio.html', 'B'));
    await runAutofill(p);
    await expect(p.locator('input[name=auth][value=y]')).toBeChecked();
    await expect(p.locator('input[name=g][value=m]')).not.toBeChecked();
  } finally {
    await h.close();
  }
});
