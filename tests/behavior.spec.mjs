import { planForAgent } from '../validator/agent-plan.mjs';
import { test, expect } from '@playwright/test';
import { inspectContractAssociation, readHandoffBundle } from '../validator/contract-association.mjs';

for (const locale of ['ru', 'en', 'zh']) {
  test(locale + ' design agent and coding agent share the downloaded revision', async ({page,request}) => {
    await page.goto('/actoglyph/' + locale + '/');
    const card = page.locator('.exchange');
    const file = await card.locator('a[download]').getAttribute('href');
    const bundle = await (await request.get(file)).json();
    const plan = await planForAgent(bundle);
    const contract = bundle.contract.bridge;
    await expect(card).toContainText(contract.data.displays[0].source.dataset);
    await expect(card).toContainText(contract.motion.sequences[0].sequenceId);
    await expect(card.locator('.stamp')).toContainText(plan.contractRevision);
    const roles = card.getByRole('button');
    await roles.last().press('Enter');
    await expect(roles.last()).toHaveAttribute('aria-pressed','true');
    await expect(card.locator('#contract-view')).toBeHidden();
    const units = plan.work.units.filter(unit=>unit.kind==='identity');
    await expect(card.locator('#plan-view dt')).toHaveText(units.map(unit=>unit.ref));
    expect(await card.locator('#plan-view dd').evaluateAll(nodes=>nodes.map(el=>el.dataset.status))).toEqual(units.map(unit=>unit.eligibility));
    await expect(card.locator('.question')).toContainText(plan.destinations[0].questionIds[0]);
    await expect(card.locator('.stamp')).toContainText(plan.digest.slice(0,8));
    await roles.first().click();
    await expect(card.locator('#contract-view')).toBeVisible();
  });

  test(locale + ' switch and both annotated breakpoints point at the same dialog', async ({page}) => {
    await page.goto('/actoglyph/' + locale + '/');
    const key = page.locator('.workbench .switch');
    await expect(key).toBeHidden();
    await page.locator('.breakdown > summary').press('Enter');
    await expect(key).toBeVisible();
    const target = await key.getAttribute('aria-controls');
    const modal = page.getByRole('dialog');
    await key.press('Enter');
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('id', target);
    await expect(modal.locator('mark')).toHaveText([target, target]);
    await page.keyboard.press('Escape');
    await expect(key).toBeFocused();
    await page.emulateMedia({reducedMotion: 'reduce'});
    await key.click();
    await modal.locator('button').click();
    await expect(key).toBeFocused();

    const layers = page.locator('.specimen');
    const visible = layers.locator('pre:visible');
    await expect(visible).not.toContainText('[action=');
    await layers.locator('button').last().click();
    expect((await visible.innerText()).split('contact-button [action=modal:' + target + ']')).toHaveLength(3);
    await layers.locator('button').first().click();
    await expect(visible).not.toContainText('[action=');
  });

  test(locale + ' demo matches its linked draft, cancels old requests and preserves open questions', async ({ page, request }) => {
    await page.goto('/actoglyph/' + locale + '/');
    const trigger = page.locator('[data-trigger]');
    const count = page.locator('[data-count]');
    const files = async mode => {
      const panel = page.locator('[data-policy="' + mode + '"]');
      await panel.locator('summary').click();
      const links = await panel.locator('a[download]').evaluateAll(nodes => nodes.map(n => n.href));
      expect(links).toHaveLength(4);
      const [combined, snapshot, contract, association] = await Promise.all(links.map(async url => (await request.get(url)).text()));
      const report = await inspectContractAssociation(snapshot, contract, association);
      const checked = await readHandoffBundle(combined);
      expect(checked.bundle).toEqual({ snapshot: JSON.parse(snapshot), contract: JSON.parse(contract), association: JSON.parse(association) });
      expect(checked.report).toEqual(report);
      expect(report.status).toBe('linked');
      expect(report.handoffReady).toBe(false);
      const { bridge } = JSON.parse(contract);
      expect(bridge.openQuestions[0]).toMatchObject({ id: 'contact-action', blocking: true, status: 'open' });
      const transition = bridge.interaction.stateMachines[0].transitions[0];
      expect(transition.to).toBe(mode === 'auto' ? 'loading' : 'failed');
      await expect(panel.locator('code')).toContainText(transition.event + ' → ' + transition.to);
      return snapshot;
    };
    const manual = await files('manual');
    await trigger.press('Enter');
    await expect(count).toHaveText('0');
    await trigger.press('Enter');
    await expect(count).toHaveText('1');
    await page.locator('[data-mode="auto"]').click();
    await expect(count).toHaveText('0');
    expect(await files('auto')).toBe(manual);
    await trigger.click();
    await expect(count).toHaveText('1');
    await expect(page.locator('[data-support-demo]')).toHaveAttribute('data-state', 'available');
    await trigger.click();
    await expect(count).toHaveText('0');
  });
}
