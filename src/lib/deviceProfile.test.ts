import { beforeEach, describe, expect, it } from 'vitest';
import { clearDeviceProfile, getDeviceProfile, saveDeviceProfile } from './deviceProfile';

describe('deviceProfile', () => {
  beforeEach(() => {
    localStorage.clear();
    clearDeviceProfile();
  });

  it('começa vazio', () => {
    expect(getDeviceProfile()).toBeNull();
  });

  it('guarda e devolve nome e telefone só no aparelho', () => {
    saveDeviceProfile({ fullName: 'Ana Clara Souza', phone: '34999991111' });
    expect(getDeviceProfile()).toEqual({ fullName: 'Ana Clara Souza', phone: '34999991111' });
    expect(localStorage.getItem('bw_casanova_device_profile_v1')).toContain('Ana Clara Souza');
  });

  it('ignora conteúdo inválido', () => {
    localStorage.setItem('bw_casanova_device_profile_v1', '{"x":1}');
    expect(getDeviceProfile()).toBeNull();
    localStorage.setItem('bw_casanova_device_profile_v1', 'não é json');
    expect(getDeviceProfile()).toBeNull();
  });

  it('limpa', () => {
    saveDeviceProfile({ fullName: 'Ana Clara Souza', phone: '34999991111' });
    clearDeviceProfile();
    expect(getDeviceProfile()).toBeNull();
  });
});
