#include <bits/stdc++.h>
using namespace std;
// fast 7-card evaluator
static int top5(int m){int r=0,n=0;for(int i=12;i>=0&&n<5;i--)if(m>>i&1){r=r*13+i;n++;}return r;}
static int strt(int m){int x=(m<<1)|(m>>12&1);for(int h=13;h>=4;h--)if(((x>>(h-4))&31)==31)return h;return 0;}
int eval(const int*c){int cnt[13]={0},s[4]={0},m=0;for(int i=0;i<7;i++){int r=c[i]/4;cnt[r]++;s[c[i]%4]|=1<<r;m|=1<<r;}
 for(int k=0;k<4;k++)if(__builtin_popcount(s[k])>=5){int h=strt(s[k]);if(h)return (8<<24)+h;return (5<<24)+top5(s[k]);}
 int q=-1,t=-1,t2=-1,p=-1,p2=-1;for(int r=12;r>=0;r--){if(cnt[r]==4)q=r;else if(cnt[r]==3){if(t<0)t=r;else if(t2<0)t2=r;}else if(cnt[r]==2){if(p<0)p=r;else if(p2<0)p2=r;}}
 auto kick=[&](int ex,int n){int v=0;for(int r=12;r>=0&&n;r--)if((m>>r&1)&&!(ex>>r&1)){v=v*13+r;n--;}return v;};
 if(q>=0)return (7<<24)+q*13+kick(1<<q,1);
 if(t>=0&&(t2>=0||p>=0))return (6<<24)+t*13+max(t2,p);
 int h=strt(m);if(h)return (4<<24)+h;
 if(t>=0)return (3<<24)+t*169+kick(1<<t,2);
 if(p2>=0)return (2<<24)+(p*13+p2)*13+kick((1<<p)|(1<<p2),1);
 if(p>=0)return (1<<24)+p*2197+kick(1<<p,3);
 return top5(m);}
int main(){vector<vector<pair<int,int>>>H(169);
 for(int a=0;a<52;a++)for(int b=a+1;b<52;b++){int x=max(a/4,b/4),y=min(a/4,b/4);bool su=a%4==b%4;int id=(x==y)?x*13+x:su?x*13+y:y*13+x;H[id].push_back({a,b});}
 mt19937 g(7);
 for(int i=0;i<169;i++)for(int j=0;j<169;j++){if(j<i){continue;}double w=0;int n=0,N=8000;
  while(n<N){auto A=H[i][g()%H[i].size()],B=H[j][g()%H[j].size()];if(A.first==B.first||A.first==B.second||A.second==B.first||A.second==B.second)continue;
   uint64_t u=1ULL<<A.first|1ULL<<A.second|1ULL<<B.first|1ULL<<B.second;int ca[7]={A.first,A.second},cb[7]={B.first,B.second};
   for(int k=2;k<7;){int c=g()%52;if(u>>c&1)continue;u|=1ULL<<c;ca[k]=cb[k]=c;k++;}
   int ea=eval(ca),eb=eval(cb);w+=ea>eb?1:ea==eb?.5:0;n++;}
  // card-removal weight
  int combos=0;for(auto&A:H[i])for(auto&B:H[j])if(A.first!=B.first&&A.first!=B.second&&A.second!=B.first&&A.second!=B.second)combos++;
  printf("%d %d %.5f %d\n",i,j,w/N,combos);}
}
