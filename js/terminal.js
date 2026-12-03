(function () {
  'use strict';

  var body = document.getElementById('term-body');
  var form = document.getElementById('term-form');
  var input = document.getElementById('term-cmd');
  var quickBar = document.getElementById('term-quick');
  if (!body || !form || !input) return;

  var commands = {
    help: 'Available commands:\n  about       who I am\n  experience  where I have worked\n  projects    selected client work\n  skills      tools and methods\n  education   academic background\n  certs       certifications\n  contact     how to reach me\n  resume      download my resume (PDF)\n  clear       clear the screen',
    about: 'Padmasree Sakthivel — Business Analyst in InsurTech & P&C insurance.\nCS background with a QA mindset. I turn complex requirements into clear, buildable solutions.',
    experience: 'JUL 2024 - PRESENT  Business Analyst, Solartis Technology Services (Madurai)\nJAN 2024 - JUL 2024  Quality Analyst Intern, Solartis Technology Services (Coimbatore)',
    projects: '01 Verdant       (Commercial Insurance)\n02 RT Connector  (API & Integration)\n03 CoverWhale    (Policy & Rules)\nOutcomes: ~20% improved stability · ~25% fewer defects · sprint rework 5 to 2.',
    skills: 'Requirements, BRD/FRD, user stories, gap analysis, UAT, Postman, SQL, Advanced Excel, Power BI, Python/Pandas, Agile/Scrum, Jenkins, JIRA, Confluence, Visio, Figma, Drools, UiPath.',
    education: 'B.E. Computer Science and Engineering, Hindusthan Institute of Technology, Coimbatore (AUG 2020 - MAY 2024).',
    certs: 'Business Analysis Fundamentals (Microsoft) | Foundations of UX Design (Google) | OCI AI Foundations, Generative AI Professional, Oracle AI Vector Search, Data Science (Oracle) | ML & Computer Networking (Infosys Springboard) | Python Basic (HackerRank)',
    contact: 'Email: spadmasree15@gmail.com\nPhone: (+91) 9500712946\nLinkedIn: https://www.linkedin.com/in/padmasree-s-analyst/\nLocation: Madurai, Tamil Nadu, India',
    resume: 'Downloading Padmasree.pdf ...'
  };

  var cmdNames = Object.keys(commands).concat(['clear']);
  var history = [];
  var historyIndex = -1;

  function print(text, cls) {
    var d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = text;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }

  function runCommand(rawCmd) {
    var cmd = (rawCmd || '').trim().toLowerCase();
    if (!cmd) return;

    history.push(cmd);
    historyIndex = history.length;

    print('guest:~$ ' + cmd, 'cmd');

    if (cmd === 'clear') {
      body.innerHTML = '';
      return;
    }

    if (commands[cmd]) {
      print(commands[cmd]);
      if (cmd === 'resume') {
        var a = document.createElement('a');
        a.href = 'Padmasree.pdf';
        a.download = 'Padmasree.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } else {
      print("command not found: " + cmd + ". Type 'help' or click a command pill above.");
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var val = input.value;
    input.value = '';
    runCommand(val);
  });

  // Up/Down history & Tab autocomplete
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex > 0) {
        historyIndex -= 1;
        input.value = history[historyIndex];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex < history.length - 1) {
        historyIndex += 1;
        input.value = history[historyIndex];
      } else {
        historyIndex = history.length;
        input.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      var partial = input.value.trim().toLowerCase();
      if (!partial) return;
      var matches = cmdNames.filter(function (c) { return c.indexOf(partial) === 0; });
      if (matches.length === 1) {
        input.value = matches[0];
      } else if (matches.length > 1) {
        print('suggestions: ' + matches.join('  '));
      }
    }
  });

  if (quickBar) {
    quickBar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-cmd]');
      if (!btn) return;
      runCommand(btn.getAttribute('data-cmd'));
      input.focus();
    });
  }

  document.getElementById('term').addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    input.focus();
  });
})();
