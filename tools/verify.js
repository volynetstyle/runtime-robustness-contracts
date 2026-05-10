'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { runStaticChecks } = require('./static-check.js');
const { runContracts } = require('./contracts.js');

const createMatrixMarkdown = (matrix) => {
  const lines = [
    '| Test | baseline | primordials | explicit-contract |',
    '| --- | :---: | :---: | :---: |',
  ];

  for (const row of matrix) {
    lines[lines.length] = [
      '|',
      row.test,
      '|',
      row.baseline,
      '|',
      row.primordials,
      '|',
      row.explicitContract,
      '|',
    ].join(' ');
  }

  return lines.join('\n');
};

const createVerificationMarkdown = (result) => [
  '# Verification report',
  '',
  `Status: ${result.ok ? 'passed' : 'failed'}`,
  `Security claim: ${result.securityClaim}`,
  `Robustness claim: ${result.robustnessClaim}`,
  '',
  '## Passed checks',
  '',
  ...result.contracts.map((contract) => `- ${contract}`),
  '',
  '## Correctness matrix',
  '',
  createMatrixMarkdown(result.matrix),
  '',
].join('\n');

const writeVerificationReport = (result) => {
  const reportsDir = path.join(__dirname, '..', 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(
    path.join(reportsDir, 'verification.json'),
    JSON.stringify(result, null, 2)
  );
  fs.writeFileSync(
    path.join(reportsDir, 'verification.md'),
    createVerificationMarkdown(result)
  );
};

const verifyProject = async () => {
  const staticFindings = runStaticChecks();

  if (staticFindings.length > 0) {
    return {
      ok: false,
      staticFindings,
      contracts: [],
    };
  }

  const contractResult = await runContracts();

  return {
    ok: true,
    staticFindings,
    contracts: contractResult.passed,
    matrix: contractResult.matrix,
    securityClaim: contractResult.securityClaim,
    robustnessClaim: contractResult.robustnessClaim,
  };
};

const main = async () => {
  const result = await verifyProject();

  if (!result.ok) {
    console.error(JSON.stringify(result, null, 2));
    process.exitCode = 1;
    return;
  }

  writeVerificationReport(result);
  console.log(JSON.stringify(result, null, 2));
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  verifyProject,
};
