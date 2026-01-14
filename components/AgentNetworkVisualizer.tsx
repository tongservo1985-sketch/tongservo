import React, { useEffect, useRef } from 'react';
import p5 from 'p5';
import { AgentProfile, ProjectTask, AgentRole } from '../types';
import { C_SUITE, WORKER_ARMY } from '../constants';

interface VisualizerProps {
  activeAgents: Set<string>;
  tasks: ProjectTask[];
}

export const AgentNetworkVisualizer: React.FC<VisualizerProps> = ({ activeAgents, tasks }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeAgentsRef = useRef(activeAgents);
  const tasksRef = useRef(tasks);

  // Keep refs synced to avoid stale closures in p5 loop
  useEffect(() => {
    activeAgentsRef.current = activeAgents;
    tasksRef.current = tasks;
  }, [activeAgents, tasks]);

  useEffect(() => {
    if (!containerRef.current) return;

    const sketch = (p: p5) => {
      let agents: AgentNode[] = [];
      let packets: DataPacket[] = [];
      
      const COLOR_YELLOW = p.color(234, 179, 8);
      const COLOR_GREEN = p.color(34, 197, 94);
      const COLOR_DIM = p.color(234, 179, 8, 40);

      class AgentNode {
        id: string;
        profile: AgentProfile;
        pos: p5.Vector;
        targetPos: p5.Vector;
        size: number;
        isActive: boolean;
        pulse: number;

        constructor(profile: AgentProfile, x: number, y: number) {
          this.id = profile.id;
          this.profile = profile;
          this.pos = p.createVector(x, y + 200);
          this.targetPos = p.createVector(x, y);
          this.size = profile.role === AgentRole.CEO ? 45 : 30;
          this.isActive = false;
          this.pulse = 0;
        }

        update(width: number, height: number, totalActiveWorkers: number, workerIndex: number) {
          this.isActive = activeAgentsRef.current.has(this.id);
          
          const cx = width / 2;
          const commandY = height * 0.18;
          const missionY = height * 0.48;
          const standbyY = height * 0.85;

          if (this.profile.role === AgentRole.CEO) {
            this.targetPos.set(cx, commandY);
          } else if (this.profile.role === AgentRole.CTO) {
            this.targetPos.set(cx - width * 0.25, commandY + 40);
          } else if (this.profile.role === AgentRole.PM) {
            this.targetPos.set(cx + width * 0.25, commandY + 40);
          } else {
            // WORKERS
            if (this.isActive) {
              // Move to Active Swarm Circle
              const angle = p.map(workerIndex, 0, Math.max(1, totalActiveWorkers), 0, p.TWO_PI) - p.HALF_PI;
              const radiusX = Math.min(width * 0.38, 350);
              const radiusY = Math.min(height * 0.22, 180);
              
              this.targetPos.set(cx + p.cos(angle) * radiusX, missionY + p.sin(angle) * radiusY);
              
              // Occasionally emit data packets to Command agents
              if (p.frameCount % 100 === 0 && p.random() > 0.5) {
                 const dest = p.random() > 0.5 ? agents.find(a => a.profile.role === AgentRole.PM) : agents.find(a => a.profile.role === AgentRole.CTO);
                 if (dest) packets.push(new DataPacket(this.pos, dest.pos, 'upload'));
              }
            } else {
              // Move to Standby Grid (Bottom)
              const standbyIndex = WORKER_ARMY.findIndex(w => w.id === this.id);
              const cols = 8;
              const row = Math.floor(standbyIndex / cols);
              const col = standbyIndex % cols;
              const totalInRow = Math.min(cols, WORKER_ARMY.length - (row * cols));
              const rowWidth = (totalInRow - 1) * 55;
              const startX = cx - rowWidth / 2;
              
              this.targetPos.set(startX + (col * 55), standbyY + (row * 45));
            }
          }

          this.pos.lerp(this.targetPos, 0.06);
          if (this.isActive) this.pulse += 0.12;
        }

        draw() {
          const isExec = this.profile.role !== AgentRole.WORKER;
          
          // Draw Connection lines for Active Swarm
          if (this.isActive && !isExec) {
             const pmNode = agents.find(a => a.profile.role === AgentRole.PM);
             if (pmNode) {
                p.stroke(234, 179, 8, 30);
                p.strokeWeight(1);
                p.line(this.pos.x, this.pos.y, pmNode.pos.x, pmNode.pos.y);
             }
          }

          p.push();
          p.translate(this.pos.x, this.pos.y);

          // Node Animation
          if (this.isActive) {
            p.noFill();
            p.stroke(COLOR_YELLOW);
            p.strokeWeight(1);
            const ring = this.size + 12 + p.sin(this.pulse) * 6;
            p.circle(0, 0, ring);
            
            // Rotating scanner bits
            p.rotate(this.pulse * 0.3);
            p.stroke(234, 179, 8, 100);
            p.arc(0, 0, ring + 8, ring + 8, 0, p.QUARTER_PI);
            p.arc(0, 0, ring + 8, ring + 8, p.PI, p.PI + p.QUARTER_PI);
          }

          // Node Body
          p.fill(0, 200);
          p.stroke(this.isActive ? COLOR_YELLOW : p.color(255, 20));
          p.strokeWeight(isExec ? 3 : 1);
          p.circle(0, 0, this.size);

          // Icon
          p.fill(255);
          p.noStroke();
          p.textAlign(p.CENTER, p.CENTER);
          p.textSize(this.size * 0.5);
          p.text(this.profile.icon, 0, 0);

          // Label
          if (this.isActive || !isExec) {
            p.textSize(8);
            p.fill(this.isActive ? COLOR_YELLOW : 100);
            p.text(this.profile.name.split(' ')[0], 0, this.size / 2 + 12);
          }

          p.pop();
        }
      }

      class DataPacket {
        pos: p5.Vector;
        target: p5.Vector;
        type: 'instruction' | 'upload';
        speed: number;
        completed: boolean;
        t: number;

        constructor(start: p5.Vector, target: p5.Vector, type: 'instruction' | 'upload') {
          this.pos = start.copy();
          this.target = target.copy();
          this.type = type;
          this.speed = p.random(0.01, 0.03);
          this.completed = false;
          this.t = 0;
        }

        update() {
           this.t += this.speed;
           if (this.t >= 1) this.completed = true;
        }

        draw() {
           const current = p5.Vector.lerp(this.pos, this.target, this.t);
           p.noStroke();
           p.fill(this.type === 'instruction' ? COLOR_YELLOW : COLOR_GREEN);
           p.circle(current.x, current.y, 4);
        }
      }

      p.setup = () => {
        const w = containerRef.current?.offsetWidth || 800;
        const h = containerRef.current?.offsetHeight || 600;
        p.createCanvas(w, h);
        
        // Populate agents
        [...C_SUITE, ...WORKER_ARMY].forEach(profile => {
           agents.push(new AgentNode(profile, w/2, h/2));
        });
      };

      p.draw = () => {
        p.clear();
        const w = p.width;
        const h = p.height;
        const cx = w/2;
        
        // Background Grid
        p.stroke(234, 179, 8, 10);
        for(let x=0; x<w; x+=50) p.line(x, 0, x, h);
        for(let y=0; y<h; y+=50) p.line(0, y, w, y);

        // Zone Markers
        p.textAlign(p.LEFT);
        p.textSize(10);
        p.fill(234, 179, 8, 80);
        p.text("COMMAND SECTOR", 30, h * 0.15);
        p.text("SWARM EXECUTION SPHERE", 30, h * 0.45);
        p.text("STANDBY GRID", 30, h * 0.82);

        // Update & Draw Agents
        const activeWorkers = agents.filter(a => a.isActive && a.profile.role === AgentRole.WORKER);
        let counter = 0;
        agents.forEach(a => {
           let idx = -1;
           if (a.isActive && a.profile.role === AgentRole.WORKER) idx = counter++;
           a.update(w, h, activeWorkers.length, idx);
           a.draw();
        });

        // Packets
        for (let i = packets.length - 1; i >= 0; i--) {
           packets[i].update();
           packets[i].draw();
           if (packets[i].completed) packets.splice(i, 1);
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

  return <div ref={containerRef} className="w-full h-full relative" />;
};
