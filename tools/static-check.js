'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { staticRules } = require('../src/contracts/policy.js');

const createCallPattern = (method) => new RegExp(`\\.${method}\\s*\\(`);

const hasRobustnessZone = (source) => /@robustness-zone\s+\S+/.test(source);

const checkSource = (source, options) => {
  if (!hasRobustnessZone(source)) return [];

  const findings = [];
  const lines = source.split(/\r?\n/);
  const forbiddenDynamicCalls = options.forbiddenDynamicCalls;

  for (let index = 0; index < lines.length; index++) {
    const previous = lines[index - 1] || '';
    if (/robustness-ignore-next-line:/.test(previous)) continue;

    const line = lines[index];

    for (const method of forbiddenDynamicCalls) {
      if (!createCallPattern(method).test(line)) continue;

      findings[findings.length] = {
        rule: options.rule,
        zone: options.zone,
        file: options.file,
        line: index + 1,
        method,
        message: (
          `Forbidden dynamic call .${method}() in robustness zone. ` +
          'Use an approved internal operation or an explicit internal container API.'
        ),
      };
    }
  }

  return findings;
};

const runStaticChecks = () => {
  const findings = [];

  for (const rule of staticRules) {
    for (const file of rule.files) {
      const source = fs.readFileSync(file, 'utf8');
      const sourceFindings = checkSource(source, {
        rule: rule.id,
        zone: rule.zone,
        file: path.relative(process.cwd(), file),
        forbiddenDynamicCalls: rule.forbiddenDynamicCalls,
      });

      for (const finding of sourceFindings) {
        findings[findings.length] = finding;
      }
    }
  }

  return findings;
};

module.exports = {
  checkSource,
  runStaticChecks,
};
