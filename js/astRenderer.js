/**
 * AST SVG Renderer for TinyLang.
 * Converts an AST structure into an interactive SVG layout with zoom, pan, and node highlights.
 */

export class ASTRenderer {
  constructor(svgElementId, containerElementId) {
    this.svg = document.getElementById(svgElementId);
    this.container = document.getElementById(containerElementId);
    this.g = this.svg.querySelector('g') || this.createMainGroup();
    
    this.nodeWidth = 130;
    this.nodeHeight = 56;
    this.siblingSpacing = 30;
    this.levelSpacing = 100;
    
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.startX = 0;
    this.startY = 0;
    
    this.setupInteractivity();
  }

  createMainGroup() {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    this.svg.appendChild(g);
    return g;
  }

  setupInteractivity() {
    // Mouse wheel zoom
    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = 1.1;
      const oldZoom = this.zoom;
      
      if (e.deltaY < 0) {
        this.zoom = Math.min(this.zoom * zoomFactor, 3);
      } else {
        this.zoom = Math.max(this.zoom / zoomFactor, 0.2);
      }

      // Center zoom around mouse position relative to SVG
      const rect = this.svg.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      this.panX = mouseX - (mouseX - this.panX) * (this.zoom / oldZoom);
      this.panY = mouseY - (mouseY - this.panY) * (this.zoom / oldZoom);
      
      this.updateTransform();
    });

    // Click and drag pan
    this.svg.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; // Left click only
      this.isPanning = true;
      this.startX = e.clientX - this.panX;
      this.startY = e.clientY - this.panY;
      this.svg.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isPanning) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.updateTransform();
    });

    window.addEventListener('mouseup', () => {
      if (this.isPanning) {
        this.isPanning = false;
        this.svg.style.cursor = 'grab';
      }
    });

    this.svg.style.cursor = 'grab';
  }

  updateTransform() {
    this.g.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`);
  }

  resetView() {
    this.zoom = 1;
    const svgRect = this.svg.getBoundingClientRect();
    this.panX = svgRect.width / 2;
    this.panY = 40;
    this.updateTransform();
  }

  // Convert raw AST into layout-friendly nodes
  convertAST(node) {
    if (!node) return null;

    let label = node.type;
    let value = '';
    let children = [];
    let styleClass = 'node-default';

    switch (node.type) {
      case 'Program':
        label = 'Program';
        styleClass = 'node-program';
        children = node.statements.map(s => this.convertAST(s)).filter(Boolean);
        break;
      case 'Block':
        label = 'Block';
        styleClass = 'node-block';
        children = node.statements.map(s => this.convertAST(s)).filter(Boolean);
        break;
      case 'FunctionDeclaration':
        label = node.name;
        value = `${node.returnType}`;
        styleClass = 'node-program';
        children = [this.convertAST(node.body)];
        break;
      case 'VarDeclaration':
        label = '=';
        value = `${node.varType} ${node.name}`;
        styleClass = 'node-let';
        children = node.expr ? [this.convertAST(node.expr)] : [];
        break;
      case 'ReturnStatement':
        label = 'return';
        styleClass = 'node-print';
        children = node.expr ? [this.convertAST(node.expr)] : [];
        break;
      case 'AssignStatement':
        label = '=';
        value = node.name;
        styleClass = 'node-assign';
        children = [this.convertAST(node.expr)];
        break;
      case 'IfStatement':
        label = 'if';
        styleClass = 'node-control';
        children = [
          this.convertAST(node.condition),
          this.convertAST(node.thenBranch)
        ];
        if (node.elseBranch) {
          children.push(this.convertAST(node.elseBranch));
        }
        break;
      case 'WhileStatement':
        label = 'while';
        styleClass = 'node-control';
        children = [
          this.convertAST(node.condition),
          this.convertAST(node.body)
        ];
        break;
      case 'PrintStatement':
        label = 'print';
        styleClass = 'node-print';
        children = [this.convertAST(node.expr)];
        break;
      case 'BinaryExpression':
        label = node.operator;
        styleClass = 'node-operator';
        children = [
          this.convertAST(node.left),
          this.convertAST(node.right)
        ];
        break;
      case 'UnaryExpression':
        label = node.operator;
        styleClass = 'node-operator';
        children = [this.convertAST(node.expr)];
        break;
      case 'Literal':
        label = String(node.value);
        value = node.literalType;
        styleClass = node.literalType === 'NUMBER' ? 'node-num' : 'node-bool';
        break;
      case 'Identifier':
        label = node.name;
        value = 'ID';
        styleClass = 'node-id';
        break;
    }

    return {
      label,
      value,
      type: node.type,
      line: node.line,
      col: node.col,
      start: node.start,
      end: node.end,
      styleClass,
      children,
      x: 0,
      y: 0,
      mod: 0 // modifier to center parents over children
    };
  }

  // Position layout algorithm (using standard spacing rules)
  calculatePositions(node, depth = 0, nextXByLevel = {}) {
    if (!node) return;

    node.y = depth * this.levelSpacing;

    if (node.children.length === 0) {
      // Leaf node placement
      const currentLevelX = nextXByLevel[depth] || 0;
      node.x = currentLevelX;
      nextXByLevel[depth] = currentLevelX + this.nodeWidth + this.siblingSpacing;
    } else {
      // Internal node layout: Layout children first
      for (const child of node.children) {
        this.calculatePositions(child, depth + 1, nextXByLevel);
      }

      // Position parent relative to children
      const leftChildX = node.children[0].x;
      const rightChildX = node.children[node.children.length - 1].x;
      const desiredParentX = (leftChildX + rightChildX) / 2;

      const currentLevelX = nextXByLevel[depth] || 0;
      if (desiredParentX < currentLevelX) {
        // Shift subtree to avoid overlap
        const shiftAmount = currentLevelX - desiredParentX;
        this.shiftSubtree(node, shiftAmount);
        node.x = currentLevelX;
        nextXByLevel[depth] = currentLevelX + this.nodeWidth + this.siblingSpacing;
      } else {
        node.x = desiredParentX;
        nextXByLevel[depth] = desiredParentX + this.nodeWidth + this.siblingSpacing;
      }
    }
  }

  shiftSubtree(node, amount) {
    node.x += amount;
    for (const child of node.children) {
      this.shiftSubtree(child, amount);
    }
  }

  // Draw curves and nodes inside SVG
  render(ast, activeNodeHighlightPredicate = null) {
    this.g.innerHTML = ''; // Clear previous SVG contents
    if (!ast) return;

    const visualTree = this.convertAST(ast);
    if (!visualTree) return;

    // Run layout calculator
    const nextXByLevel = {};
    this.calculatePositions(visualTree, 0, nextXByLevel);

    // Shift tree so it's centered around 0 initially
    const rootShift = -visualTree.x;
    this.shiftSubtree(visualTree, rootShift);

    // Draw elements
    this.drawConnections(visualTree);
    this.drawNodes(visualTree, activeNodeHighlightPredicate);
    
    this.resetView();
  }

  drawConnections(node) {
    for (const child of node.children) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      
      const x1 = node.x;
      const y1 = node.y + this.nodeHeight / 2;
      const x2 = child.x;
      const y2 = child.y - this.nodeHeight / 2;
      
      // Smooth cubic bezier curves
      const midY = (y1 + y2) / 2;
      const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
      
      path.setAttribute('d', d);
      path.setAttribute('class', 'tree-connection');
      this.g.appendChild(path);
      
      this.drawConnections(child);
    }
  }

  drawNodes(node, activeNodeHighlightPredicate) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const x = node.x - this.nodeWidth / 2;
    const y = node.y - this.nodeHeight / 2;

    group.setAttribute('transform', `translate(${x}, ${y})`);
    
    // Check if node should highlight
    let classes = `tree-node ${node.styleClass}`;
    if (activeNodeHighlightPredicate && activeNodeHighlightPredicate(node)) {
      classes += ' node-highlighted';
    }
    group.setAttribute('class', classes);
    group.setAttribute('data-line', node.line);
    group.setAttribute('data-col', node.col);

    // 1. Drop shadow / glow rect
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', this.nodeWidth);
    rect.setAttribute('height', this.nodeHeight);
    rect.setAttribute('rx', 12);
    rect.setAttribute('ry', 12);
    rect.setAttribute('class', 'node-box');
    group.appendChild(rect);

    // 2. Type text label (e.g. "LetStatement" in small caption style)
    const typeText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    typeText.setAttribute('x', this.nodeWidth / 2);
    typeText.setAttribute('y', 20);
    typeText.setAttribute('text-anchor', 'middle');
    typeText.setAttribute('class', 'node-title');
    typeText.textContent = node.type;
    group.appendChild(typeText);

    // 3. Value/Operator text label (main text, bold)
    const valText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    valText.setAttribute('x', this.nodeWidth / 2);
    valText.setAttribute('y', 42);
    valText.setAttribute('text-anchor', 'middle');
    valText.setAttribute('class', 'node-value');
    
    // Label details
    let displayText = node.label;
    if (node.value) {
      displayText += `: ${node.value}`;
    }
    // Truncate if long
    if (displayText.length > 14) {
      displayText = displayText.slice(0, 12) + '...';
    }
    
    valText.textContent = displayText;
    group.appendChild(valText);

    // Node click/hover events -> highlight editor line
    group.addEventListener('click', () => {
      const event = new CustomEvent('node-click', { detail: { line: node.line, col: node.col, start: node.start, end: node.end } });
      window.dispatchEvent(event);
    });

    this.g.appendChild(group);

    for (const child of node.children) {
      this.drawNodes(child, activeNodeHighlightPredicate);
    }
  }
}
