import React, { useEffect, useRef } from 'react';
import p5 from 'p5';
import { AgentProfile, ProjectTask, AgentRole } from '../types';
import { C_SUITE, WORKER_ARMY } from '../constants';

interface KnowledgeGraphProps {
  activeAgents: Set<string>;
  tasks: ProjectTask[];
}

export const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({ activeAgents, tasks }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeAgentsRef = useRef(activeAgents);
  const tasksRef = useRef(tasks);

  useEffect(() => {
    activeAgentsRef.current = activeAgents;
    tasksRef.current = tasks;
  }, [activeAgents, tasks]);

  useEffect(() => {
    if (!containerRef.current) return;

    const sketch = (p: p5) => {
      let nodes: Node[] = [];
      let particles: Particle[] = [];
      
      const THEME_YELLOW = p.color(234, 179, 8);
      const THEME_GREEN = p.color(34, 197, 94);
      const THEME_DIM = p.color(234, 179, 8, 40);

      class Node {
        id: string;
        profile: AgentProfile;
        pos: p5.Vector;
        targetPos: p5.Vector;
        size: number;
        isActive: boolean = false;
        
        constructor(profile: AgentProfile, x: number, y: number) {
          this.id = profile.id;
          this.profile = profile;
          this.pos = p.createVector(x, y);
          this.targetPos = p.createVector(x, y);
          this.size = profile.role === AgentRole.CEO ? 50 : 35;
        }

        update(width: number, height: number) {
          this.isActive = activeAgentsRef.current.has(this.id);
          const cx = width / 2;
          const cy = height / 2;

          // Hierarchical Positioning
          if (this.profile.role === AgentRole.CEO) {
            this.targetPos.set(cx, height * 0.15);
          } else if (this.profile.role === AgentRole.CTO) {
            this.targetPos.set(cx - width * 0.2, height * 0.35);
          } else if (this.profile.role === AgentRole.PM) {
            this.targetPos.set(cx + width * 0.2, height * 0.35);
          } else {
            // Workers in a bottom grid or semi-circle
            const workerIdx = WORKER_ARMY.findIndex(w => w.id === this.id);
            const cols = 6;
            const row = Math.floor(workerIdx / cols);
            const col = workerIdx % cols;
            const gridSpacing = width / (cols + 1);
            this.targetPos.set(gridSpacing * (col + 1), height * 0.75 + row * 60);
          }

          this.pos.lerp(this.targetPos, 0.08);
        }

        draw() {
          p.push();
          p.translate(this.pos.x, this.pos.y);

          // Connection Lines to Parents
          p.noFill();
          p.strokeWeight(1);
          if (this.isActive) {
            p.stroke(THEME_YELLOW);
            // Pulse effect
            const pulse = p.sin(p.frameCount * 0.1) * 10;
            p.ellipse(0, 0, this.size + pulse, this.size + pulse);
          } else {
            p.stroke(THEME_DIM);
          }

          // Body
          p.fill(5);
          p.stroke(this.isActive ? THEME_YELLOW : THEME_DIM);
          p.strokeWeight(2);
          p.ellipse(0, 0, this.size, this.size);

          // Icon
          p.noStroke();
          p.fill(this.isActive ? 255 : 150);
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(this.size * 0.4);
          p.text(this.profile.icon, 0, 0);

          // Label
          p.textSize(10);
          p.fill(this.isActive ? THEME_YELLOW : 100);
          p.text(this.profile.name.split(' ')[0], 0, this.size / 2 + 15);

          p.pop();
        }
      }

      class Particle {
        pos: p5.Vector;
        target: p5.Vector;
        t: number = 0;
        speed: number;

        constructor(start: p5.Vector, end: p5.Vector) {
          this.pos = start.copy();
          this.target = end.copy();
          this.speed = p.random(0.01, 0.03);
        }

        update() {
          this.t += this.speed;
          return this.t >= 1;
        }

        draw() {
          const current = p5.Vector.lerp(this.pos, this.target, this.t);
          p.fill(THEME_YELLOW);
          p.noStroke();
          p.circle(current.x, current.y, 4);
        }
      }

      p.setup = () => {
        const w = containerRef.current?.offsetWidth || 800;
        const h = containerRef.current?.offsetHeight || 600;
        p.createCanvas(w, h);
        
        [...C_SUITE, ...WORKER_ARMY].forEach(profile => {
          nodes.push(new Node(profile, w/2, h/2));
        });
      };

      p.draw = () => {
        p.background(5, 5, 5, 100);
        
        // Draw Static Connections
        p.strokeWeight(1);
        p.stroke(255, 255, 255, 10);
        const ceo = nodes.find(n => n.id === 'ceo-01');
        const cto = nodes.find(n => n.id === 'arch-01');
        const pm = nodes.find(n => n.id === 'pm-01');

        if (ceo && cto) p.line(ceo.pos.x, ceo.pos.y, cto.pos.x, cto.pos.y);
        if (ceo && pm) p.line(ceo.pos.x, ceo.pos.y, pm.pos.x, pm.pos.y);

        nodes.forEach(n => {
          n.update(p.width, p.height);
          
          // Connect active workers to PM/CTO
          if (n.profile.role === AgentRole.WORKER && n.isActive) {
            const boss = n.profile.id.includes('builder') ? cto : pm;
            if (boss) {
              p.stroke(THEME_YELLOW, 50);
              p.line(n.pos.x, n.pos.y, boss.pos.x, boss.pos.y);
              
              if (p.frameCount % 40 === 0) {
                particles.push(new Particle(boss.pos, n.pos));
              }
            }
          }
          n.draw();
        });

        for (let i = particles.length - 1; i >= 0; i--) {
          if (particles[i].update()) {
            particles.splice(i, 1);
          } else {
            particles[i].draw();
          }
        }
      };

      p.windowResized = () => {
        if (containerRef.current) {
          p.resizeCanvas(containerRef.current.offsetWidth, containerRef.current.offsetHeight);
        }
      };
    };

    const myP5 = new p5(sketch, containerRef.current);
    return () => myP5.remove();
  }, []);

  return <div ref={containerRef} className="w-full h-full" />;
};
