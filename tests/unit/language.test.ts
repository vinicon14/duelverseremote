// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import i18n, { setAppLanguage } from '@/i18n';
describe('idioma escolhido no cabeçalho', () => {
  it('Português Brasil traduz o botão de criação de duelo', async () => {
    await setAppLanguage('pt-BR');
    expect(i18n.t('duels.createDuel')).toBe('Criar Duelo');
    expect(document.documentElement.lang).toBe('pt-BR');
  });
});
