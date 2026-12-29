// Freestanding wasm32. No heap, random generator, world ownership or game clock.
// The JS caller keeps dynamic obstacles, diplomatic decisions and save data.
#define API(name) extern "C" __attribute__((export_name(#name)))
#define HOST(name) extern "C" __attribute__((import_module("env"),import_name(#name)))
HOST(distance) double distance(double,double); // same Math.hypot rounding, even at ties
HOST(probe) double probe(double,double,double,double);
HOST(openCell) int openCell(double,double);
HOST(clearLeg) int clearLeg(double,double,double,double);
using Index=unsigned short;
static double absd(double x){return __builtin_fabs(x);}

namespace life {
// Match individuals.js exactly. Never consume RNG here or choose a new
// intention for a guard on post, a traveller on break, or a committed actor.
static double fade(double at,double now,double span){
 const double f=1-(now-at)/span;return f<0?0:f;
}
API(resolve) double resolve(double bold,double health,double fatigue,double hurt,double loss,double now){
 return bold*.59+(health>1?1:health)*.67-fatigue*.21
        -.34*fade(hurt,now,25)-.32*fade(loss,now,180);
}
API(intent) int intent(double nerve,double tired,double alert,double u,double v,
                       int recent,int seat,int watching,int inspecting){
 const double watch=.26+.4*alert+.45*u+(recent?.55:0)-(watching?.24:0);
 const double inspect=.37+.43*nerve+.3*(1-u)+(recent?.45:0)-(inspecting?.32:0);
 const double rest=tired+.21*v+(seat?.42:0)-(recent?.62:0);
 if(rest>watch&&rest>inspect)return 2;
 return inspect>watch?1:0;
}
constexpr int capacity=256;
struct Position {double x,z;};
Position unit[capacity],site[capacity];
Index list[capacity*capacity];unsigned offset[capacity+1];
API(units) Position* units(){return unit;}
API(sites) Position* sites(){return site;}
API(matches) Index* matches(){return list;}
API(starts) unsigned* starts(){return offset;}
API(limit) int limit(){return capacity;}
// Index ranges per squad, always in roster/site order. Never cache health,
// rivalries or ammunition: earlier exchanges can change them within one tick.
// Negative radius means broad phase only (live feet may differ from leaders).
API(neighbors) void neighbors(int count,int camps,double box,double radius){
 if(count<0||count>capacity||camps<0||camps>capacity)return;
 const Position *targets=camps?site:unit;
 int size=0;
 for(int i=0;i<count;++i){
  offset[i]=size;
  const auto a=unit[i];
  for(int j=0;j<(camps?camps:count);++j){
   if(!camps&&j==i)continue;
   double dx=a.x-targets[j].x;
   if(absd(dx)>box)continue;
   double dz=a.z-targets[j].z;
   if(absd(dz)>box)continue;
   if(radius>=0&&distance(dx,dz)>radius)continue;
   list[size++]=j;
  }
 }
 offset[count]=size;
}
}

namespace local {
constexpr int n=69, cells=n*n, half=n/2, center=cells/2;
constexpr double pitch=.46;
int via[cells],queue[cells],size;
float rank[cells];
double remaining[cells];
Index cost[cells];
double waypoints[2*(cells+1)];
API(localPoints) double* localPoints(){return waypoints;}
static void push(int k){
 int i=size++;
 while(i){
  int p=(i-1)/2;
  if(rank[queue[p]]<=rank[k])break;
  queue[i]=queue[p];i=p;
 }
 queue[i]=k;
}
static int pop(){
 int top=queue[0],last=queue[--size],i=0;
 while(i*2+1<size){
  int j=i*2+1;
  if(j+1<size&&rank[queue[j+1]]<rank[queue[j]])++j;
  if(rank[last]<=rank[queue[j]])break;
  queue[i]=queue[j];i=j;
 }
 queue[i]=last;
 return top;
}
static bool line(double x,double z,double dx,double dz,double length){
 int count=int(__builtin_ceil(length/.24));
 for(int j=1;j<=count;j++)if(!openCell(x+dx*j/count,z+dz*j/count))return false;
 return true;
}
// Keep Float32 heap priorities, signed neighbor order and reverse path storage
// in lockstep with local-route.js, including the best partial path on timeout.
API(planLocal) int planLocal(double mx,double mz,double tx,double tz,int sign){
 auto x=[&](int i){return mx+(i%n-half)*pitch;};
 auto z=[&](int i){return mz+(i/n-half)*pitch;};
 __builtin_memset(via,-1,sizeof(via));
 queue[0]=via[center]=center;size=1;
 const bool occupied=!openCell(tx,tz);
 int best=center,len=0;
 double left=remaining[center]=distance(tx-mx,tz-mz);
 constexpr int steps[]={1,n,-1,-n};
 for(int j=0;size&&j<(occupied?160:1400);++j){
  int i=pop();
  double a=x(i),b=z(i),d=remaining[i];
  if(d<left){left=d;best=i;}
  if(!occupied&&d<2.4&&line(a,b,tx-a,tz-b,d)){
   best=i;waypoints[len++]=tx;waypoints[len++]=tz;break;
  }
  if(i<n||i>=n*(n-1)||i%n==0||i%n==n-1)continue;
  for(int step:steps){
   int k=i+sign*step;
   if(via[k]!=-1)continue;
   double u=x(k),v=z(k);
   // One host call checks both the destination and this particular edge.
   // A blocked midpoint can still be approached from another direction.
   double result=probe(u,v,a,b);
   if(result<0){if(result==-2)via[k]=-2;continue;}
   remaining[k]=result;
   via[k]=i;cost[k]=cost[i]+1;
   rank[k]=result+pitch*.53*cost[k];
   push(k);
  }
 }
 for(int j=best;j!=center;j=via[j]){
  waypoints[len++]=x(j);waypoints[len++]=z(j);
 }
 return len;
}
}

namespace field {
// Weighted search with a tournament tree over the original unordered list.
// A tie must choose the lowest CURRENT slot, including after swap-and-pop.
constexpr int cap=16384, table=cap*2;
struct Node {double x,z,cost,score;int parent;};
Node nodes[cap];
int winner[2*cap],slots[cap],keys[table];
double points[2*cap];
API(fieldPoints) double* fieldPoints(){return points;}
static void set(int slot,int id){
 slots[slot]=id;
 int k=cap+slot;
 winner[k]=id<0?0:slot+1;
 while((k/=2)){
  int a=winner[k*2],b=winner[k*2+1];
  winner[k]=!b||(a&&nodes[slots[a-1]].score<=nodes[slots[b-1]].score)?a:b;
 }
}
static int rounded(double x){
 double f=__builtin_floor(x);
 return int(f)+(x-f>=.5);
}
// 0 marks an empty hash bucket. World coordinates are within +/-1500 m.
static int bucket(double x,double z){
 int key=rounded(x)*4096+rounded(z)+10000000;
 unsigned j=(unsigned(key)*2654435761u)>>17;
 while(keys[j]&&keys[j]!=key)j=(j+1)&(table-1);
 return j;
}
API(search) int search(double mx,double mz,double tx,double tz,int pitch){
 __builtin_memset(keys,0,sizeof(keys));
 __builtin_memset(winner,0,sizeof(winner));
 constexpr int moves[][2]={{1,0},{0,1},{-1,0},{0,-1},{1,1},{1,-1},{-1,1},{-1,-1}};
 int size=1,used=1;
 nodes[0]={mx,mz,0,0,-1};set(0,0);
 const double diagonal=distance(1,1)*pitch;
 for(int i=0;size&&i<6800;++i){
  int slot=winner[1]-1,id=slots[slot],last=slots[--size];
  set(size,-1);
  if(slot!=size)set(slot,last);
  const Node a=nodes[id];
  if(distance(a.x-tx,a.z-tz)<20&&clearLeg(a.x,a.z,tx,tz)){
   int len=2;points[0]=tx;points[1]=tz;
   for(int j=id;j!=0;j=nodes[j].parent){
    const auto &prev=nodes[nodes[j].parent];
    if(!clearLeg(prev.x,prev.z,points[len-2],points[len-1])){
     points[len++]=nodes[j].x;points[len++]=nodes[j].z;
    }
   }
   return len;
  }
  for(const auto &move:moves){
   double x=a.x+move[0]*pitch,z=a.z+move[1]*pitch;
   int j=bucket(x,z);
   if(keys[j]||!clearLeg(a.x,a.z,x,z))continue;
   if(used>=cap)return -1; // rerun in the unbounded JS store
   keys[j]=rounded(x)*4096+rounded(z)+10000000;
   double cost=a.cost+(move[0]&&move[1]?diagonal:pitch);
   nodes[used]={x,z,cost,cost+distance(x-tx,z-tz)*1.13,id};
   set(size++,used++);
  }
 }
 return 0;
}
}
