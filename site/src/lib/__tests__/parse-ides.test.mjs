import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { IDE_CONFIG_PATH } from '../constants.mjs';
import { loadIdeCatalog, parseIdeConfig } from '../parse-ides.mjs';

describe('parse-ides', () => {
  it('givenMissingProjectPath_whenParseIdeConfig_thenThrowsError', () => {
    const brokenConfig = `
readonly SUPPORTED_IDES="cursor"
get_ide_path() {
    case "$scope" in
        global)
            case "$ide" in
                cursor) echo "$HOME/.cursor/skills" ;;
                *) echo "" ;;
            esac
            ;;
        project)
            case "$ide" in
                *) echo "" ;;
            esac
            ;;
    esac
}
`;

    assert.throws(() => parseIdeConfig(brokenConfig), /Missing project installation path/i);
  });

  it('givenLiveConfigSh_whenLoadIdeCatalog_thenMatchesSupportedIdesDeclaration', () => {
    const ides = loadIdeCatalog(IDE_CONFIG_PATH);
    const rawConfig = fs.readFileSync(IDE_CONFIG_PATH, 'utf8');
    const declaredIds = rawConfig
      .match(/SUPPORTED_IDES="([^"]+)"/)[1]
      .trim()
      .split(/\s+/);

    assert.ok(declaredIds.length >= 1);
    assert.deepEqual(
      ides.map((ide) => ide.id),
      declaredIds
    );

    const antigravity = ides.find((ide) => ide.id === 'antigravity');
    assert.ok(antigravity);
    assert.deepEqual(antigravity.aliases, ['antigravity-ide']);
    assert.equal(antigravity.globalPath, '~/.gemini/config/skills');
    assert.equal(antigravity.projectPath, './.agents/skills');
  });
});
